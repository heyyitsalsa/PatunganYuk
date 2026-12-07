import "../../js/app.js";
import { getDb, query, requireViewer } from "../core/app-data.js";
import { mountTopbar } from "../components/shell.js";
import { openSheet } from "../components/sheet.js";
import { showToast } from "../components/toast.js";
import { hydrateIcons, iconSvg } from "../components/icons.js";
import { avatarHtml, escapeHtml, debounce } from "../utils/dom.js";
import { allocateProportional, formatIDR, parseIDR } from "../utils/money.js";
import { buildItemAllocations, splitCustom, splitEqual } from "../services/split-engine.js";
import { loadDraft } from "../services/expense-draft.js";
import { createId } from "../utils/id.js";

let db;
let viewer;
let expenseId;
let expense;
let items = [];
let members = [];
let state = {
  method: "equal",
  customMode: "item",
  selected: new Set(),
  manualAmounts: {},
  allocations: [],
  open: new Set(),
};

const debouncedSave = debounce(() => saveDraft(), 250);

function selectedMembers() {
  return members.filter((member) => state.selected.has(member.memberId));
}

function currentTotals() {
  return expense.totals;
}

function equalPreview() {
  const selected = selectedMembers();
  if (!selected.length) return null;
  return splitEqual({
    total: expense.totals.total,
    members: selected.map((member) => ({ memberId: member.memberId, userId: member.userId })),
    payerUserId: viewer.id,
  });
}

function itemPreview() {
  const selected = selectedMembers();
  if (!selected.length) return { error: "Pilih minimal satu anggota." };
  try {
    const result = buildItemAllocations({
      items,
      allocations: state.allocations,
      memberIds: selected.map((member) => member.memberId),
    });
    const extrasTotal = expense.totals.tax + expense.totals.service + expense.totals.delivery + expense.totals.tip + expense.totals.other;
    const weights = selected.map((member) => result.memberSubtotals[member.memberId] ?? 0);
    const extras = allocateProportional(extrasTotal, weights);
    const discounts = allocateProportional(expense.totals.discount, weights);
    const memberAmounts = selected.map((member, index) => ({
      memberId: member.memberId,
      userId: member.userId,
      itemsSubtotal: result.memberSubtotals[member.memberId] ?? 0,
      adjustmentsShare: extras[index],
      discountShare: discounts[index],
      amount: (result.memberSubtotals[member.memberId] ?? 0) + extras[index] - discounts[index],
    }));
    const allocatedTotal = memberAmounts.reduce((sum, member) => sum + member.amount, 0);
    return {
      result,
      members: memberAmounts,
      allocatedTotal,
      missing: expense.totals.total - allocatedTotal,
      valid: result.allAllocated && allocatedTotal === expense.totals.total,
    };
  } catch (error) {
    return { error: error.message };
  }
}

function manualPreview() {
  const selected = selectedMembers();
  const total = selected.reduce((sum, member) => sum + (state.manualAmounts[member.memberId] ?? 0), 0);
  return { total, missing: expense.totals.total - total, valid: total === expense.totals.total && selected.length > 0 };
}

function itemAllocationsFor(itemId, memberId) {
  return state.allocations.filter((allocation) => allocation.itemId === itemId && allocation.memberId === memberId);
}

function usedUnits(itemId) {
  const rows = state.allocations.filter((allocation) => allocation.itemId === itemId);
  let units = 0;
  const blocks = new Set();
  for (const row of rows) {
    if (row.mode === "quantity") units += row.units;
    else if (!blocks.has(row.shareGroupId)) {
      blocks.add(row.shareGroupId);
      units += row.units;
    }
  }
  return units;
}

function availableUnits(itemId, memberId) {
  const item = items.find((row) => row.id === itemId);
  if (!item) return 0;
  const ownQuantity = state.allocations
    .filter((allocation) => allocation.itemId === itemId && allocation.memberId === memberId && allocation.mode === "quantity")
    .reduce((sum, allocation) => sum + allocation.units, 0);
  const shared = state.allocations.some((allocation) => allocation.itemId === itemId && allocation.memberId === memberId && allocation.mode === "shared");
  if (shared) return 0;
  return Math.max(0, item.qty - (usedUnits(itemId) - ownQuantity));
}

function setAllocations(next) {
  state.allocations = next;
  render();
  debouncedSave();
}

function toggleMember(memberId, selected) {
  if (selected) state.selected.add(memberId);
  else {
    state.selected.delete(memberId);
    state.allocations = state.allocations.filter((allocation) => allocation.memberId !== memberId);
  }
  render();
  debouncedSave();
}

function toggleItem(itemId, memberId, checked) {
  const existing = itemAllocationsFor(itemId, memberId).filter((allocation) => allocation.mode === "quantity");
  if (checked) {
    if (availableUnits(itemId, memberId) < 1) {
      showToast("Stok item ini sudah habis. Gunakan “Bagi bersama”.", { type: "warning" });
      render();
      return;
    }
    if (!existing.length) {
      state.allocations.push({ itemId, memberId, mode: "quantity", units: 1, weight: 1, shareGroupId: null });
    }
  } else {
    state.allocations = state.allocations.filter((allocation) => !(allocation.itemId === itemId && allocation.memberId === memberId && allocation.mode === "quantity"));
  }
  setAllocations(state.allocations);
}

function changeUnits(itemId, memberId, delta) {
  const allocation = state.allocations.find((row) => row.itemId === itemId && row.memberId === memberId && row.mode === "quantity");
  if (!allocation) return;
  const max = availableUnits(itemId, memberId) + allocation.units;
  const units = Math.min(max, Math.max(1, allocation.units + delta));
  if (units === allocation.units) return;
  allocation.units = units;
  setAllocations(state.allocations);
}

function openShareSheet(itemId) {
  const item = items.find((row) => row.id === itemId);
  const remaining = item.qty - usedUnits(itemId);
  if (remaining < 1) {
    showToast("Tidak ada sisa unit untuk dibagi bersama.", { type: "warning" });
    return;
  }
  const body = `
    <p class="card__meta">Bagikan <strong>${remaining} unit ${escapeHtml(item.name)}</strong> secara bersama. Setiap anggota menerima bagian yang sama.</p>
    <div class="list" style="margin-top:12px">
      ${members.map((member) => `<label class="check" style="padding:8px 0"><input type="checkbox" data-share-member="${member.memberId}" ${state.selected.has(member.memberId) ? "checked" : ""}><span class="check__box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6 9 17l-5-5"/></svg></span><span class="check__label">${escapeHtml(member.name)}</span></label>`).join("")}
    </div>
  `;
  const sheet = openSheet({
    title: "Bagi item bersama",
    body,
    actions: [
      { label: "Batal", variant: "outline" },
      {
        label: "Bagi bersama",
        variant: "primary",
        onClick: () => {
          const selected = [...sheet.root.querySelectorAll("[data-share-member]:checked")].map((input) => input.dataset.shareMember);
          if (selected.length < 2) {
            showToast("Pilih minimal dua anggota.", { type: "warning" });
            return false;
          }
          const shareGroupId = `sg_${itemId}_${Date.now()}`;
          for (const memberId of selected) {
            state.allocations.push({ itemId, memberId, mode: "shared", units: remaining, weight: 1, shareGroupId });
          }
          setAllocations(state.allocations);
          showToast("Item dibagi bersama.", { type: "success" });
          return true;
        },
      },
    ],
  });
}

function renderEqual() {
  const preview = equalPreview();
  const amounts = new Map((preview?.members ?? []).map((member) => [member.memberId, member.amount]));
  document.getElementById("equal-count").textContent = `${state.selected.size} dari ${members.length} dipilih`;
  document.getElementById("equal-members").innerHTML = members.map((member) => `
    <div class="split-member ${state.selected.has(member.memberId) ? "is-selected" : ""}">
      <div class="split-member__head">
        <label class="check split-member__check"><input type="checkbox" data-equal-member="${member.memberId}" aria-label="Pilih ${escapeHtml(member.name)}" ${state.selected.has(member.memberId) ? "checked" : ""}><span class="check__box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6 9 17l-5-5"/></svg></span></label>
        ${avatarHtml(member.name, { size: "md", userId: member.userId })}
        <div class="split-member__body"><span class="split-member__name">${escapeHtml(member.name)}${member.userId === viewer.id ? " (Kamu)" : ""}</span><span class="split-member__meta">Bagian sama rata</span></div>
        <span class="split-member__amount">${formatIDR(amounts.get(member.memberId) ?? 0)}</span>
      </div>
    </div>`).join("");
  document.getElementById("equal-summary").innerHTML = summaryRows(null, preview?.members ?? [], preview?.members?.reduce((sum, member) => sum + member.amount, 0) ?? 0);
  document.getElementById("equal-valid").className = `split-valid ${state.selected.size ? "is-ok" : ""}`;
  document.getElementById("equal-valid").textContent = state.selected.size ? "Pembagian sudah sesuai total." : "Pilih minimal satu anggota.";
  document.getElementById("equal-members").querySelectorAll("[data-equal-member]").forEach((input) => {
    input.addEventListener("change", () => toggleMember(input.dataset.equalMember, input.checked));
  });
}

function summaryRows(totals, memberAmounts, allocatedTotal) {
  const extras = expense.totals.tax + expense.totals.service + expense.totals.delivery + expense.totals.tip + expense.totals.other;
  return `
    <div class="split-summary__row"><span>Subtotal item</span><strong>${formatIDR(expense.totals.subtotal)}</strong></div>
    <div class="split-summary__row"><span>Pajak &amp; biaya</span><strong>${formatIDR(extras)}</strong></div>
    <div class="split-summary__row"><span>Diskon</span><strong>−${formatIDR(expense.totals.discount)}</strong></div>
    <div class="split-summary__row split-summary__row--total"><span>Total dibagikan</span><strong>${formatIDR(allocatedTotal)}</strong></div>`;
}

function renderItem() {
  const preview = itemPreview();
  const amounts = new Map((preview.members ?? []).map((member) => [member.memberId, member]));
  const resultAllocations = new Map();
  if (preview.result) {
    for (const item of preview.result.items) {
      for (const allocation of item.allocations) {
        resultAllocations.set(`${item.itemId}:${allocation.memberId}`, allocation);
      }
    }
  }
  document.getElementById("item-count").textContent = `${state.selected.size} dari ${members.length} dipilih`;

  document.getElementById("item-members").innerHTML = members.map((member) => {
    const memberPreview = amounts.get(member.memberId);
    const allocationCount = state.allocations.filter((allocation) => allocation.memberId === member.memberId).length;
    const open = state.open.has(member.memberId);
    const itemRows = items.map((item) => {
      const quantity = state.allocations.find((allocation) => allocation.itemId === item.id && allocation.memberId === member.memberId && allocation.mode === "quantity");
      const shared = state.allocations.find((allocation) => allocation.itemId === item.id && allocation.memberId === member.memberId && allocation.mode === "shared");
      const computed = resultAllocations.get(`${item.id}:${member.memberId}`);
      const remaining = item.qty - usedUnits(item.id);
      const checked = Boolean(quantity || shared);
      const sharedMembers = shared
        ? state.allocations.filter((allocation) => allocation.itemId === item.id && allocation.shareGroupId === shared.shareGroupId).map((allocation) => members.find((row) => row.memberId === allocation.memberId)?.name).filter(Boolean)
        : [];
      return `<div class="split-item">
        <label class="check"><input type="checkbox" data-item-check="${item.id}" data-item-member="${member.memberId}" ${checked ? "checked" : ""} ${shared ? "disabled" : ""} aria-label="${escapeHtml(item.name)} untuk ${escapeHtml(member.name)}"><span class="check__box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6 9 17l-5-5"/></svg></span></label>
        <span class="split-item__body">
          <span class="split-item__name">${escapeHtml(item.name)}</span>
          <span class="split-item__meta">${item.qty} × ${formatIDR(item.unitPrice)}</span>
          ${shared ? `<span class="split-item__shared">${iconSvg("users", { size: 10 })} Dibagi bersama ${escapeHtml(sharedMembers.join(", "))}</span>` : remaining > 0 ? `<span class="split-item__shared"><button type="button" data-share-item="${item.id}" data-share-member="${member.memberId}">Bagi bersama</button></span>` : ""}
        </span>
        ${quantity && item.qty > 1 ? `<span class="split-item__qty"><button type="button" data-qty-step="-1" data-item-id="${item.id}" data-member-id="${member.memberId}" aria-label="Kurangi">−</button><span>${quantity.units}</span><button type="button" data-qty-step="1" data-item-id="${item.id}" data-member-id="${member.memberId}" aria-label="Tambah">+</button></span>` : ""}
        <span class="split-item__amount">${formatIDR(computed?.amount ?? 0)}</span>
      </div>`;
    }).join("");

    return `<div class="split-member ${state.selected.has(member.memberId) ? "is-selected" : ""} ${open ? "is-open" : ""}">
      <div class="split-member__head">
        <label class="check split-member__check"><input type="checkbox" data-item-member-check="${member.memberId}" aria-label="Pilih ${escapeHtml(member.name)}" ${state.selected.has(member.memberId) ? "checked" : ""}><span class="check__box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6 9 17l-5-5"/></svg></span></label>
        <button class="split-member__main" type="button" data-toggle-member="${member.memberId}">
          ${avatarHtml(member.name, { size: "md", userId: member.userId })}
          <span class="split-member__body"><span class="split-member__name">${escapeHtml(member.name)}${member.userId === viewer.id ? " (Kamu)" : ""}</span><span class="split-member__meta">${allocationCount} item</span></span>
          <span class="split-member__amount">${formatIDR(memberPreview?.amount ?? 0)}</span>
          <span class="split-member__chevron" data-icon="chevron-down" data-icon-size="16"></span>
        </button>
      </div>
      <div class="split-member__panel"><div><div class="split-items">${itemRows}</div></div></div>
    </div>`;
  }).join("");

  document.getElementById("item-summary").innerHTML = summaryRows(null, preview.members ?? [], preview.allocatedTotal ?? 0) + (preview.missing > 0 ? `<div class="split-summary__row"><span>Belum dialokasikan</span><strong>${formatIDR(preview.missing)}</strong></div>` : "");
  const valid = document.getElementById("item-valid");
  valid.className = `split-valid ${preview.valid ? "is-ok" : ""}`;
  valid.textContent = preview.error
    ? preview.error
    : preview.valid
      ? "Pembagian sudah sesuai total."
      : preview.missing > 0
        ? `Total pembagian kurang ${formatIDR(preview.missing)}.`
        : "Masih ada item yang belum dialokasikan.";
  updateNextState();
  hydrateIcons(document.getElementById("item-members"));

  document.getElementById("item-members").querySelectorAll("[data-toggle-member]").forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.dataset.toggleMember;
      if (state.open.has(id)) state.open.delete(id);
      else state.open.add(id);
      render();
    });
  });
  document.getElementById("item-members").querySelectorAll("[data-item-member-check]").forEach((input) => {
    input.addEventListener("change", () => toggleMember(input.dataset.itemMemberCheck, input.checked));
  });
  document.getElementById("item-members").querySelectorAll("[data-item-check]").forEach((input) => {
    input.addEventListener("change", () => toggleItem(input.dataset.itemCheck, input.dataset.itemMember, input.checked));
  });
  document.getElementById("item-members").querySelectorAll("[data-qty-step]").forEach((button) => {
    button.addEventListener("click", () => changeUnits(button.dataset.itemId, button.dataset.memberId, Number(button.dataset.qtyStep)));
  });
  document.getElementById("item-members").querySelectorAll("[data-share-item]").forEach((button) => {
    button.addEventListener("click", () => openShareSheet(button.dataset.shareItem));
  });
}

function renderManual() {
  const selected = selectedMembers();
  if (!Object.keys(state.manualAmounts).length) {
    const preview = equalPreview();
    for (const member of preview?.members ?? []) state.manualAmounts[member.memberId] = member.amount;
  }
  document.getElementById("manual-list").innerHTML = selected.map((member) => `
    <div class="manual-row">
      ${avatarHtml(member.name, { size: "sm", userId: member.userId })}
      <span class="manual-row__body"><span class="manual-row__name">${escapeHtml(member.name)}${member.userId === viewer.id ? " (Kamu)" : ""}</span></span>
      <input inputmode="numeric" data-manual-member="${member.memberId}" value="${state.manualAmounts[member.memberId] ?? 0}" aria-label="Nominal ${escapeHtml(member.name)}">
    </div>`).join("");
  updateManualSummary();
  document.getElementById("manual-list").querySelectorAll("[data-manual-member]").forEach((input) => {
    input.addEventListener("input", () => {
      state.manualAmounts[input.dataset.manualMember] = parseIDR(input.value);
      updateManualSummary();
      debouncedSave();
    });
  });
}

function updateManualSummary() {
  const preview = manualPreview();
  document.getElementById("manual-summary").innerHTML = summaryRows(null, [], preview.total) + `<div class="split-summary__row"><span>Selisih</span><strong>${preview.missing === 0 ? "Rp0" : formatIDR(Math.abs(preview.missing))}</strong></div>`;
  const valid = document.getElementById("manual-valid");
  valid.className = `split-valid ${preview.valid ? "is-ok" : ""}`;
  valid.textContent = preview.valid ? "Pembagian sudah sesuai total." : preview.missing > 0 ? `Total pembagian kurang ${formatIDR(preview.missing)}.` : `Total pembagian lebih ${formatIDR(-preview.missing)}.`;
  updateNextState();
}

function updateNextState() {
  let valid = false;
  if (state.method === "equal") valid = state.selected.size > 0;
  else if (state.customMode === "item") {
    const preview = itemPreview();
    valid = Boolean(preview.valid);
  } else valid = manualPreview().valid;
  document.getElementById("split-next").disabled = !valid;
}

function render() {
  document.querySelectorAll("[data-method]").forEach((tab) => tab.setAttribute("aria-selected", String(tab.dataset.method === state.method)));
  document.querySelectorAll("[data-custom-mode]").forEach((tab) => tab.setAttribute("aria-selected", String(tab.dataset.customMode === state.customMode)));
  document.getElementById("equal-panel").hidden = state.method !== "equal";
  document.getElementById("custom-panel").hidden = state.method !== "custom";
  document.getElementById("item-panel").hidden = state.customMode !== "item";
  document.getElementById("manual-panel").hidden = state.customMode !== "manual";
  document.getElementById("split-note-text").textContent =
    state.method === "equal"
      ? `Tagihan dibagi rata untuk ${state.selected.size} anggota terpilih.`
      : state.customMode === "item"
        ? "Centang item yang dikonsumsi tiap anggota. Item bisa dibagi bersama."
        : "Masukkan nominal khusus untuk tiap anggota.";
  if (state.method === "equal") renderEqual();
  else if (state.customMode === "item") renderItem();
  else renderManual();
  updateNextState();
}

function saveDraft() {
  if (!expense) return;
  const now = new Date().toISOString();
  db.transaction((data) => {
    const existing = data.split_drafts.find((row) => row.expenseId === expenseId && row.userId === viewer.id);
    const record = {
      id: existing?.id ?? createId("drf"),
      expenseId,
      userId: viewer.id,
      method: state.method,
      customMode: state.customMode,
      selectedMemberIds: [...state.selected],
      manualAmounts: state.manualAmounts,
      itemSelections: state.allocations,
      updatedAt: now,
    };
    if (existing) Object.assign(existing, record);
    else data.split_drafts.push(record);
  });
}

async function next() {
  saveDraft();
  location.href = `payer.html?expenseId=${expenseId}`;
}

function wire() {
  document.querySelectorAll("[data-method]").forEach((tab) => {
    tab.addEventListener("click", () => {
      state.method = tab.dataset.method;
      render();
      debouncedSave();
    });
  });
  document.querySelectorAll("[data-custom-mode]").forEach((tab) => {
    tab.addEventListener("click", () => {
      state.customMode = tab.dataset.customMode;
      if (state.customMode === "manual" && !Object.keys(state.manualAmounts).length) {
        const preview = equalPreview();
        for (const member of preview?.members ?? []) state.manualAmounts[member.memberId] = member.amount;
      }
      render();
      debouncedSave();
    });
  });
  document.querySelectorAll("[data-select-all]").forEach((button) => {
    button.addEventListener("click", () => {
      const target = button.dataset.selectAll;
      if (state.selected.size === members.length) {
        state.selected.clear();
        state.allocations = [];
      } else {
        state.selected = new Set(members.map((member) => member.memberId));
      }
      render();
      debouncedSave();
    });
  });
  document.getElementById("split-next").addEventListener("click", next);
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  expenseId = query("expenseId");
  const draftExpense = loadDraft(db, expenseId);
  if (!draftExpense) {
    document.getElementById("main").innerHTML = `<div class="state state--error"><h1 class="state__title">Pengeluaran tidak ditemukan</h1><div class="state__actions"><a class="btn btn--primary btn--block" href="../groups/index.html">Kembali</a></div></div>`;
    return;
  }
  expense = draftExpense.expense;
  items = draftExpense.items;
  const group = db.data.groups.find((row) => row.id === expense.groupId);
  if (!group) {
    showToast("Grup tidak ditemukan.", { type: "danger" });
    location.replace("../groups/index.html");
    return;
  }
  if (expense.splitStatus === "final") {
    location.replace(`../expenses/detail.html?id=${expense.id}`);
    return;
  }

  members = db.data.members
    .filter((member) => member.groupId === expense.groupId && member.status === "active")
    .map((member) => {
      const user = db.data.users.find((row) => row.id === member.userId);
      return { memberId: member.id, userId: member.userId, name: user?.name ?? "Anggota" };
    });
  state.selected = new Set(members.map((member) => member.memberId));
  state.open.add(members[0]?.memberId);

  const draft = db.data.split_drafts.find((row) => row.expenseId === expenseId && row.userId === viewer.id);
  if (draft) {
    state.method = draft.method === "custom" ? "custom" : "equal";
    state.customMode = draft.customMode === "manual" ? "manual" : "item";
    if (Array.isArray(draft.selectedMemberIds) && draft.selectedMemberIds.length) {
      state.selected = new Set(draft.selectedMemberIds.filter((id) => members.some((member) => member.memberId === id)));
    }
    state.manualAmounts = draft.manualAmounts ?? {};
    state.allocations = Array.isArray(draft.itemSelections) ? draft.itemSelections : [];
  }

  mountTopbar({ title: "Atur Pembagian" });
  hydrateIcons(document);
  document.getElementById("split-total").textContent = formatIDR(expense.totals.total);
  document.getElementById("split-meta").textContent = `${items.length} item + pajak & biaya`;
  wire();
  render();
}

boot();
