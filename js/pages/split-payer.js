import "../../js/app.js";
import { getDb, query, requireViewer, subscribeDb } from "../core/app-data.js";
import { mountTopbar } from "../components/shell.js";
import { showToast } from "../components/toast.js";
import { hydrateIcons, iconSvg } from "../components/icons.js";
import { avatarHtml, escapeHtml } from "../utils/dom.js";
import { formatIDR } from "../utils/money.js";
import { createId } from "../utils/id.js";
import { loadDraft } from "../services/expense-draft.js";
import {
  splitByItems,
  splitCustom,
  splitEqual,
  toExpenseAllocations,
} from "../services/split-engine.js";
import { primaryBankAccount } from "../services/selectors.js";

let db;
let viewer;
let expense;
let items;
let members;
let draft;
let payerUserId;

function banks() {
  return new Map(members.map((member) => [member.userId, primaryBankAccount(db.data, member.userId)]));
}

function render() {
  const bankMap = banks();
  document.getElementById("payer-list").innerHTML = members.map((member) => {
    const bank = bankMap.get(member.userId);
    return `<button class="payer-option ${payerUserId === member.userId ? "is-selected" : ""}" type="button" data-payer="${member.userId}">
      ${avatarHtml(member.name, { size: "lg" })}
      <span class="payer-option__body">
        <span class="payer-option__name">${escapeHtml(member.name)}${member.userId === viewer.id ? " (Kamu)" : ""}</span>
        <span class="payer-option__meta">${bank ? `${escapeHtml(bank.bankName)} · ${escapeHtml(bank.accountNumber)}` : "Rekening tersimpan di profil"}</span>
      </span>
      <span class="payer-radio">${payerUserId === member.userId ? iconSvg("check", { size: 14 }) : ""}</span>
    </button>`;
  }).join("");
  hydrateIcons(document.getElementById("payer-list"));

  const selected = members.find((member) => member.userId === payerUserId);
  const bank = selected ? bankMap.get(selected.userId) : null;
  const destination = document.getElementById("payer-destination");
  if (selected && bank) {
    destination.hidden = false;
    destination.innerHTML = `${iconSvg("check-circle", { size: 18 })}<span><strong>Tujuan transfer: ${escapeHtml(bank.accountHolder)}</strong><br>${escapeHtml(bank.bankName)} · ${escapeHtml(bank.accountNumber)}. Rekening ini hanya dipakai untuk ${escapeHtml(expense.title)}, bukan seluruh grup.</span>`;
  } else {
    destination.hidden = true;
  }

  document.querySelectorAll("[data-payer]").forEach((button) => {
    button.addEventListener("click", () => {
      payerUserId = button.dataset.payer;
      render();
    });
  });
}

function buildSplit() {
  if (!draft) throw new Error("Draft pembagian tidak ditemukan.");
  const selectedIds = (draft.selectedMemberIds ?? []).filter((id) => members.some((member) => member.memberId === id));
  const selected = (selectedIds.length ? selectedIds : members.map((member) => member.memberId))
    .map((memberId) => {
      const member = members.find((row) => row.memberId === memberId);
      return { memberId: member.memberId, userId: member.userId };
    });

  if (draft.method === "equal") {
    return splitEqual({ total: expense.totals.total, members: selected, payerUserId });
  }
  if (draft.customMode === "manual") {
    return splitCustom({
      total: expense.totals.total,
      members: selected,
      amountsByMember: draft.manualAmounts ?? {},
      payerUserId,
    });
  }
  return splitByItems({
    items,
    adjustments: expense.adjustments,
    allocations: draft.itemSelections ?? [],
    members: selected,
    payerUserId,
  });
}

function save() {
  const error = document.querySelector("[data-form-error]");
  try {
    const result = buildSplit();
    const allocationRecords = toExpenseAllocations({
      splitResult: result,
      expenseId: expense.id,
      groupId: expense.groupId,
      payerUserId,
      now: new Date().toISOString(),
      createId,
    });
    if (!allocationRecords.length) throw new Error("Tidak ada tagihan yang terbentuk.");

    const now = new Date().toISOString();
    const payer = db.data.users.find((user) => user.id === payerUserId);
    db.transaction((data) => {
      data.expense_allocations = data.expense_allocations.filter((row) => row.expenseId !== expense.id);
      data.payments = data.payments.filter((row) => row.expenseId !== expense.id);
      data.split_drafts = data.split_drafts.filter((row) => row.expenseId !== expense.id);
      data.item_allocations = data.item_allocations.filter((row) => row.expenseId !== expense.id);
      data.expense_allocations.push(...allocationRecords);

      if (result.method === "item" && result.itemResult) {
        for (const item of result.itemResult.items) {
          for (const allocation of item.allocations) {
            data.item_allocations.push({
              id: createId("alc"),
              expenseId: expense.id,
              itemId: item.itemId,
              groupId: expense.groupId,
              memberId: allocation.memberId,
              mode: allocation.mode,
              units: allocation.units,
              weight: allocation.weight ?? 1,
              shareGroupId: allocation.shareGroupId ?? null,
              amount: allocation.amount,
              createdAt: now,
            });
          }
        }
      }
      const exp = data.expenses.find((row) => row.id === expense.id);
      exp.payerUserId = payerUserId;
      exp.splitStatus = "final";
      exp.splitMethod = result.method;
      exp.splitConfig = {
        memberIds: result.members.map((member) => member.memberId),
        manualAmounts: draft.customMode === "manual" ? draft.manualAmounts : null,
      };
      exp.updatedAt = now;
      data.activities.push({
        id: createId("act"),
        groupId: expense.groupId,
        actorUserId: viewer.id,
        type: "split_saved",
        entityType: "expense",
        entityId: expense.id,
        summaryKey: "activity_split_saved",
        params: { title: expense.title, amount: expense.totals.total },
        createdAt: now,
      });
      for (const member of data.members.filter((row) => row.groupId === expense.groupId && row.status === "active" && row.userId !== viewer.id)) {
        const isPayer = member.userId === payerUserId;
        data.notifications.push({
          id: createId("ntf"),
          userId: member.userId,
          type: "bill_created",
          titleKey: "bill_created",
          bodyKey: "bill_created_body",
          params: {},
          title: isPayer ? "Pengeluaran baru" : "Tagihan baru",
          body: isPayer
            ? `${viewer.name} menambahkan ${expense.title} dengan kamu sebagai penanggung dana.`
            : `${viewer.name} membagi ${expense.title}. Payer: ${payer?.name ?? "anggota"}.`,
          link: { page: isPayer ? "expenses/detail" : "payments/index", id: isPayer ? expense.id : expense.groupId },
          groupId: expense.groupId,
          entityId: expense.id,
          isRead: false,
          actorUserId: viewer.id,
          createdAt: now,
        });
      }
    });
    showToast("Pembagian disimpan.", { type: "success" });
    setTimeout(() => location.href = `../groups/detail.html?id=${expense.groupId}`, 450);
  } catch (err) {
    error.textContent = err.message;
    error.classList.add("is-visible");
  }
}

function refreshPayerState() {
  const loaded = loadDraft(db, expense.id);
  if (!loaded) return;
  expense = loaded.expense;
  items = loaded.items;
  draft = db.data.split_drafts.find((row) => row.expenseId === expense.id && row.userId === viewer.id)
    ?? db.data.split_drafts.find((row) => row.expenseId === expense.id)
    ?? {
      method: expense.splitMethod === "custom" ? "custom" : "equal",
      customMode: "manual",
      selectedMemberIds: members.map((member) => member.memberId),
      manualAmounts: expense.splitConfig?.manualAmounts ?? {},
      itemSelections: [],
    };
  members = db.data.members
    .filter((member) => member.groupId === expense.groupId && member.status === "active")
    .map((member) => {
      const user = db.data.users.find((row) => row.id === member.userId);
      return { memberId: member.id, userId: member.userId, name: user?.name ?? "Anggota" };
    });
  render();
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  const expenseId = query("expenseId");
  const loaded = expenseId ? loadDraft(db, expenseId) : null;
  if (!loaded) {
    location.replace("../groups/index.html");
    return;
  }
  expense = loaded.expense;
  items = loaded.items;
  members = db.data.members
    .filter((member) => member.groupId === expense.groupId && member.status === "active")
    .map((member) => {
      const user = db.data.users.find((row) => row.id === member.userId);
      return { memberId: member.id, userId: member.userId, name: user?.name ?? "Anggota" };
    });
  draft = db.data.split_drafts.find((row) => row.expenseId === expenseId && row.userId === viewer.id)
    ?? db.data.split_drafts.find((row) => row.expenseId === expenseId)
    ?? {
      method: expense.splitMethod === "custom" ? "custom" : "equal",
      customMode: "manual",
      selectedMemberIds: members.map((member) => member.memberId),
      manualAmounts: expense.splitConfig?.manualAmounts ?? {},
      itemSelections: [],
    };
  payerUserId = expense.payerUserId ?? viewer.id;
  mountTopbar({ title: "Pilih Penanggung Dana", backHref: `setup.html?expenseId=${expense.id}` });
  hydrateIcons(document);
  render();
  document.getElementById("payer-save").addEventListener("click", save);
  subscribeDb(db, refreshPayerState);
}

boot();
