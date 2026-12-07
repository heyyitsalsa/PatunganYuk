import "../../js/app.js";
import { getDb, onDataChange, query, requireViewer, formatRelative, badgeFor } from "../core/app-data.js";
import {
  activeExpenses,
  groupCompletionChecklist,
  groupDetail,
  groupTotal,
  recentActivities,
  userBills,
} from "../services/selectors.js";
import { openSheet } from "../components/sheet.js";
import { confirmDialog, openOverlay } from "../components/modal.js";
import { showToast } from "../components/toast.js";
import { hydrateIcons, iconSvg } from "../components/icons.js";
import { avatarHtml, escapeHtml } from "../utils/dom.js";
import { formatIDR } from "../utils/money.js";
import { formatDateID } from "../utils/date.js";
import { createId } from "../utils/id.js";
import { mountRelativeTimes } from "../utils/time.js";
import { renderGroupAvatarElement, updateGroupAvatar } from "../core/group-avatar.js";

let db;
let viewer;
let groupId;
let currentDetail = null;
let sortAsc = false;

const CATEGORY_ICON = {
  food: "utensils",
  shopping: "shopping-bag",
  transport: "car",
  stay: "house",
  activity: "compass",
  other: "receipt",
};

function groupBills() {
  return db.data.expense_allocations.filter((bill) => bill.groupId === groupId);
}

function renderHero(detail) {
  const { group, members } = detail;
  document.getElementById("group-name").textContent = group.name;
  document.getElementById("group-meta").textContent =
    `${members.length} anggota · Dibuat ${formatDateID(group.createdAt)}`;
  const description = document.getElementById("group-description");
  description.textContent = group.description || "";
  description.hidden = !group.description;
  renderGroupAvatarElement(document.getElementById("group-icon"), group, { iconSize: 28 });
  document.getElementById("group-total").textContent = formatIDR(groupTotal(db.data, groupId));

  const bills = userBills(db.data, viewer.id, { includeSettled: true }).filter((row) => row.bill.groupId === groupId);
  const outstanding = bills.filter((row) => row.bill.status !== "verified");
  const amount = outstanding.reduce((sum, row) => sum + row.bill.payableAmount, 0);
  document.getElementById("group-my-total").textContent = formatIDR(amount);
  document.getElementById("my-bill-amount").textContent = formatIDR(amount);

  const status = outstanding.some((row) => row.bill.status === "rejected")
    ? "rejected"
    : outstanding.some((row) => row.bill.status === "pending")
      ? "pending"
      : outstanding.length
        ? "unpaid"
        : "verified";
  const badge = document.getElementById("my-bill-status");
  badge.outerHTML = status === "verified"
    ? '<span class="badge badge--paid" id="my-bill-status">Lunas</span>'
    : badgeFor(status).replace("<span ", '<span id="my-bill-status" ');

  const payableBills = groupBills().filter((bill) => bill.payableAmount > 0);
  const verifiedCount = payableBills.filter((bill) => bill.status === "verified").length;
  document.getElementById("paid-badge").textContent = `${verifiedCount}/${payableBills.length} Lunas`;
}

function renderMembers(detail) {
  const host = document.getElementById("members");
  const members = detail.members.slice(0, 5);
  const more = detail.members.length - members.length;
  host.innerHTML =
    members.map((member) => `
      <div class="group-member">
        ${avatarHtml(member.user?.name ?? "?", { size: "lg", user: member.user })}
        <span class="group-member__name">${escapeHtml((member.user?.name ?? "?").split(/\s+/)[0])}</span>
      </div>`).join("") +
    (more > 0 ? `<div class="group-member"><span class="avatar avatar--lg" style="--avatar-bg:#F7FAF8;--avatar-fg:#596D62">+${more}</span><span class="group-member__name">Lainnya</span></div>` : "");
  hydrateIcons(host);
}

function renderExpenses() {
  const expenses = activeExpenses(db.data, groupId).sort((a, b) => (sortAsc ? (a.date > b.date ? 1 : -1) : (a.date < b.date ? 1 : -1)));
  document.getElementById("expense-meta").textContent = `${expenses.length} transaksi`;
  const host = document.getElementById("expense-list");
  if (!expenses.length) {
    host.innerHTML = `<div class="state state--empty" style="padding:22px"><p class="state__title" style="font-size:16px">Belum ada pengeluaran</p><p class="state__text">Tambahkan pengeluaran pertama grup ini.</p></div>`;
    return;
  }
  host.innerHTML = expenses
    .slice(0, 6)
    .map((expense) => {
      const creator = db.data.users.find((user) => user.id === expense.createdBy);
      return `
        <a class="expense-row" href="../expenses/detail.html?id=${expense.id}">
          <span class="expense-row__icon" data-category="${escapeHtml(expense.category ?? "other")}">${iconSvg(CATEGORY_ICON[expense.category] ?? "receipt", { size: 20 })}</span>
          <span class="expense-row__body">
            <span class="expense-row__title">${escapeHtml(expense.title)} ${expense.splitStatus === "draft" ? '<span class="badge badge--neutral">Draft</span>' : ""}</span>
            <span class="expense-row__meta">${escapeHtml(creator?.name ?? "Anggota")} · ${formatDateID(expense.date)}</span>
          </span>
          <span class="expense-row__amount">${formatIDR(expense.totals.total)}</span>
        </a>`;
    })
    .join("");
}

function activityText(activity) {
  const actor = activity.actor?.name ?? "Anggota";
  const map = {
    expense_created: ["receipt", `${actor} menambahkan ${activity.params?.title ?? "pengeluaran"}`],
    payment_submitted: ["upload", `${actor} mengirim bukti pembayaran`],
    payment_approved: ["check-circle", `${actor} menyetujui pembayaran`],
    payment_rejected: ["alert-circle", `${actor} menolak pembayaran`],
    member_joined: ["user-plus", `${actor} bergabung ke grup`],
    group_created: ["users", `${actor} membuat grup`],
    split_saved: ["divide", `${actor} menyimpan pembagian`],
    group_completed: ["check-circle", "Grup diselesaikan"],
    payment_reminder_sent: ["bell", `${actor} mengirim pengingat pembayaran`],
  };
  return map[activity.type] ?? ["history", "Aktivitas baru"];
}

function renderActivities() {
  const activities = recentActivities(db.data, viewer.id, 20).filter((activity) => activity.groupId === groupId);
  const host = document.getElementById("activity-list");
  if (!activities.length) {
    host.innerHTML = `<p class="card__meta" style="padding:12px 0">Belum ada aktivitas.</p>`;
    return;
  }
  host.innerHTML = activities.slice(0, 4).map((activity) => {
    const [icon, title] = activityText(activity);
    return `<div class="list-item">
      <span class="list-item__icon">${iconSvg(icon, { size: 18 })}</span>
      <span class="list-item__body"><span class="list-item__title">${escapeHtml(title)}</span><span class="list-item__meta"><time datetime="${escapeHtml(activity.createdAt)}" data-relative-time>${formatRelative(activity.createdAt, document.documentElement.lang)}</time></span></span>
    </div>`;
  }).join("");
  hydrateIcons(host);
  mountRelativeTimes(host);
}

function canManageGroup(detail) {
  return detail.viewerRole === "owner" || detail.viewerRole === "admin";
}

function openMembersSheet(detail) {
  const body = `
    <div class="list">
      ${detail.members.map((member) => `<div class="list-item">
        ${avatarHtml(member.user?.name ?? "?", { size: "md", user: member.user })}
        <div class="list-item__body"><p class="list-item__title">${escapeHtml(member.user?.name ?? "?")}${member.userId === viewer.id ? " (Kamu)" : ""}</p><p class="list-item__meta">${member.role === "owner" ? "Owner" : member.role === "admin" ? "Admin" : "Anggota"}</p></div>
      </div>`).join("")}
    </div>
    ${canManageGroup(detail) ? `
      <button class="btn btn--secondary btn--block" type="button" data-invite-members style="margin-top:14px">Undang anggota</button>
      <button class="btn btn--outline btn--block" type="button" data-change-group-photo style="margin-top:8px">Ubah foto grup</button>
      <input type="file" id="group-photo-input" accept="image/jpeg,image/png,image/webp" hidden>
    ` : ""}
  `;
  const sheet = openSheet({
    title: "Anggota grup",
    body,
    actions: [{ label: "Tutup", variant: "outline" }],
  });
  sheet.root.querySelector("[data-invite-members]")?.addEventListener("click", () => {
    sheet.close();
    openInviteSheet(detail);
  });
  sheet.root.querySelector("[data-change-group-photo]")?.addEventListener("click", () => {
    sheet.root.querySelector("#group-photo-input")?.click();
  });
  sheet.root.querySelector("#group-photo-input")?.addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      await updateGroupAvatar(db, { groupId, file, userId: viewer.id });
      sheet.close();
      showToast("Foto grup diperbarui.", { type: "success" });
    } catch (error) {
      showToast(error.message ?? "Gagal memperbarui foto grup.", { type: "danger" });
    }
  });
}

function openInviteSheet(detail) {
  if (!canManageGroup(detail)) {
    showToast("Hanya pemilik atau admin grup yang dapat mengundang anggota.", { type: "warning" });
    return;
  }
  const memberIds = new Set(detail.members.map((member) => member.userId));
  const candidates = db.data.users.filter((user) => !memberIds.has(user.id));
  const body = candidates.length
    ? `<div class="list">${candidates.map((user) => `<div class="list-item">
        ${avatarHtml(user.name, { size: "md", user })}
        <div class="list-item__body"><p class="list-item__title">${escapeHtml(user.name)}</p><p class="list-item__meta">${escapeHtml(user.email)}</p></div>
        <button class="btn btn--secondary btn--sm" type="button" data-invite-user="${user.id}">Undang</button>
      </div>`).join("")}</div>`
    : `<div class="state state--empty"><p class="state__title" style="font-size:18px">Semua akun demo sudah bergabung</p></div>`;
  const sheet = openSheet({ title: "Undang anggota", body, actions: [{ label: "Tutup", variant: "outline" }] });
  sheet.root.querySelectorAll("[data-invite-user]").forEach((button) => {
    button.addEventListener("click", () => {
      const userId = button.dataset.inviteUser;
      const already = db.data.invitations.some((invite) => invite.groupId === groupId && invite.inviteeUserId === userId && invite.status === "pending");
      if (already) {
        showToast("Undangan sudah dikirim.", { type: "info" });
        return;
      }
      const now = new Date().toISOString();
      db.transaction((data) => {
        data.invitations.push({
          id: createId("inv"),
          groupId,
          inviterId: viewer.id,
          inviteeUserId: userId,
          inviteeEmail: db.data.users.find((user) => user.id === userId)?.email ?? "",
          status: "pending",
          createdAt: now,
          respondedAt: null,
          note: "",
        });
        data.notifications.push({
          id: createId("ntf"),
          userId,
          type: "invitation_received",
          titleKey: "invitation_received",
          bodyKey: "invitation_received_body",
          params: {},
          title: "Undangan grup",
          body: `${viewer.name} mengundangmu ke ${detail.group.name}.`,
          link: { page: "groups/invitations", id: null },
          groupId,
          entityId: groupId,
          isRead: false,
          actorUserId: viewer.id,
          createdAt: now,
        });
      });
      button.disabled = true;
      button.textContent = "Terkirim";
      showToast(`Undangan dikirim ke ${db.data.users.find((user) => user.id === userId)?.name}.`, { type: "success" });
    });
  });
}

async function completeGroup(detail) {
  if (detail?.viewerRole !== "owner") {
    showToast("Hanya pemilik grup yang dapat menyelesaikan grup.", { type: "warning" });
    return;
  }
  const checklist = groupCompletionChecklist(db.data, groupId);
  if (!checklist.ok) {
    const items = [];
    if (checklist.drafts.length) items.push(`${checklist.drafts.length} pengeluaran masih draft`);
    if (checklist.unpaid.length) items.push(`${checklist.unpaid.length} tagihan belum dibayar`);
    if (checklist.pending.length) items.push(`${checklist.pending.length} pembayaran menunggu verifikasi`);
    if (checklist.rejected.length) items.push(`${checklist.rejected.length} pembayaran ditolak`);
    openOverlay({
      title: "Grup belum bisa diselesaikan",
      body: `<p>Selesaikan hal berikut terlebih dahulu:</p><ul style="margin-top:8px;padding-left:18px;list-style:disc;color:var(--color-ink-600)">${items.map((item) => `<li>${item}</li>`).join("")}</ul>`,
      actions: [
        { label: "Lihat tagihan", variant: "secondary", onClick: () => { location.href = `../payments/index.html?groupId=${groupId}`; } },
        { label: "Tutup", variant: "primary" },
      ],
    });
    return;
  }

  const confirmed = await confirmDialog({
    title: "Selesaikan grup?",
    message: "Semua tagihan sudah lunas. Grup akan dipindahkan ke daftar selesai dan tidak bisa menerima transaksi baru.",
    confirmLabel: "Selesaikan grup",
  });
  if (!confirmed) return;

  const now = new Date().toISOString();
  db.transaction((data) => {
    const group = data.groups.find((row) => row.id === groupId);
    group.status = "completed";
    group.completedAt = now;
    group.updatedAt = now;
    data.activities.push({
      id: createId("act"),
      groupId,
      actorUserId: viewer.id,
      type: "group_completed",
      entityType: "group",
      entityId: groupId,
      summaryKey: "activity_group_completed",
      params: { name: group.name },
      createdAt: now,
    });
    for (const member of data.members.filter((row) => row.groupId === groupId && row.status === "active")) {
      data.notifications.push({
        id: createId("ntf"),
        userId: member.userId,
        type: "group_completed",
        titleKey: "group_completed",
        bodyKey: "group_completed_body",
        params: {},
        title: "Grup selesai",
        body: `${group.name} sudah lunas dan ditutup.`,
        link: { page: "groups/detail", id: groupId },
        groupId,
        entityId: groupId,
        isRead: false,
        actorUserId: viewer.id,
        createdAt: now,
      });
    }
  });
  showToast("Grup berhasil diselesaikan.", { type: "success" });
  setTimeout(() => location.reload(), 500);
}

function updateCompleteButton(detail) {
  const completeButton = document.getElementById("complete-group");
  if (!completeButton) return;
  completeButton.hidden = false;
  completeButton.disabled = false;
  completeButton.onclick = null;
  completeButton.querySelector(".complete-group-btn__title").textContent = "Selesaikan Grup";
  completeButton.querySelector(".complete-group-btn__meta").textContent = "Lihat rekap akhir dan status kewajiban";
  if (detail.group.status === "completed") {
    completeButton.disabled = true;
    completeButton.querySelector(".complete-group-btn__title").textContent = "Grup sudah selesai";
    completeButton.querySelector(".complete-group-btn__meta").textContent = "Grup ini bersifat read-only.";
  } else if (detail.viewerRole !== "owner") {
    completeButton.hidden = true;
  } else {
    completeButton.onclick = () => location.href = `complete.html?id=${groupId}`;
  }
}

function renderDetail(detail) {
  currentDetail = detail;
  renderHero(detail);
  renderMembers(detail);
  renderExpenses();
  renderActivities();
  hydrateIcons(document);
  updateCompleteButton(detail);
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  groupId = query("id");
  const detail = groupDetail(db.data, groupId, viewer.id);
  if (!detail) {
    document.getElementById("main").innerHTML = `<div class="state state--error"><div class="state__icon">!</div><h1 class="state__title">Grup tidak ditemukan</h1><p class="state__text">Grup mungkin sudah dihapus atau kamu bukan anggotanya.</p><div class="state__actions"><a class="btn btn--primary btn--block" href="index.html">Kembali ke daftar grup</a></div></div>`;
    document.getElementById("group-hero").hidden = true;
    return;
  }

  renderDetail(detail);

  document.getElementById("add-expense").href = `../expenses/add.html?groupId=${groupId}`;
  document.getElementById("see-status").addEventListener("click", () => {
    location.href = `../payments/status.html?groupId=${groupId}`;
  });
  document.getElementById("my-bill").addEventListener("click", () => {
    location.href = `../payments/index.html?groupId=${groupId}`;
  });
  document.getElementById("manage-members").addEventListener("click", () => openMembersSheet(currentDetail));
  document.getElementById("group-menu").addEventListener("click", () => openMembersSheet(currentDetail));
  document.getElementById("sort-expenses").addEventListener("click", () => {
    sortAsc = !sortAsc;
    renderExpenses();
  });

  onDataChange(() => {
    const refreshed = groupDetail(db.data, groupId, viewer.id);
    if (refreshed) renderDetail(refreshed);
  });
}

boot();
