import "../../js/app.js";
import { Database } from "../core/db.js";
import { loadSeed } from "../core/seed.js";
import { getCurrentUser, signOut } from "../services/auth-service.js";
import {
  activeExpenses,
  dashboardSummary,
  groupDetail,
  groupProgress,
  groupTotal,
  recentActivities,
  unreadNotifications,
  userBills,
  userGroups,
} from "../services/selectors.js";
import { mountBottomNav } from "../components/shell.js";
import { openSheet } from "../components/sheet.js";
import { confirmDialog } from "../components/modal.js";
import { showToast } from "../components/toast.js";
import { hydrateIcons, iconSvg } from "../components/icons.js";
import { avatarHtml, escapeHtml, initials } from "../utils/dom.js";
import { formatIDR } from "../utils/money.js";
import { createId } from "../utils/id.js";
import { formatDateID } from "../utils/date.js";
import { getStoredLanguage, setLanguage } from "../core/i18n.js";

const db = new Database({ storage: safeStorage(), seedProvider: loadSeed });
let viewer = null;

function safeStorage() {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 11) return "Selamat pagi,";
  if (hour < 15) return "Selamat siang,";
  if (hour < 18) return "Selamat sore,";
  return "Selamat malam,";
}

function relativeTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const diff = date.getTime() - Date.now();
  const minutes = Math.round(diff / 60000);
  if (Math.abs(minutes) < 60) return new Intl.RelativeTimeFormat("id", { numeric: "auto" }).format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return new Intl.RelativeTimeFormat("id", { numeric: "auto" }).format(hours, "hour");
  const days = Math.round(hours / 24);
  if (Math.abs(days) <= 7) return new Intl.RelativeTimeFormat("id", { numeric: "auto" }).format(days, "day");
  return formatDateID(value);
}

function statusBadge(status) {
  const map = {
    unpaid: ["badge--unpaid", "Belum Bayar"],
    pending: ["badge--pending", "Menunggu"],
    verified: ["badge--paid", "Sudah Bayar"],
    rejected: ["badge--rejected", "Ditolak"],
  };
  const [className, label] = map[status] ?? map.unpaid;
  return `<span class="badge ${className}">${label}</span>`;
}

function memberUsers(groupId) {
  return db.data.members
    .filter((member) => member.groupId === groupId && member.status === "active")
    .map((member) => db.data.users.find((user) => user.id === member.userId))
    .filter(Boolean);
}

function avatarStack(names, limit = 4) {
  const visible = names.slice(0, limit);
  const more = names.length - visible.length;
  return `
    <div class="avatar-stack">
      ${visible.map((name) => avatarHtml(name, { size: "sm" })).join("")}
      ${more > 0 ? `<span class="avatar-stack__more">+${more}</span>` : ""}
    </div>
  `;
}

function renderUser(user) {
  const avatar = document.getElementById("home-avatar");
  avatar.className = "avatar avatar--lg";
  avatar.style.setProperty("--avatar-bg", "rgba(255,255,255,.22)");
  avatar.style.setProperty("--avatar-fg", "#fff");
  avatar.textContent = initials(user.name);
  document.getElementById("home-greet").textContent = greeting();
  document.getElementById("home-name").textContent = user.name.split(/\s+/)[0];
}

function renderSummary() {
  const groupIds = new Set(
    db.data.members
      .filter((member) => member.userId === viewer.id && member.status === "active")
      .map((member) => member.groupId),
  );
  const expenses = db.data.expenses.filter(
    (expense) => groupIds.has(expense.groupId) && !expense.deletedAt && expense.splitStatus === "final",
  );
  const total = expenses.reduce((sum, expense) => sum + (expense.totals?.total ?? 0), 0);
  const active = userGroups(db.data, viewer.id, "active");
  const summary = dashboardSummary(db.data, viewer.id);

  document.getElementById("home-total").textContent = formatIDR(total);
  document.getElementById("home-total-meta").textContent =
    `${active.length} grup aktif · ${expenses.length} transaksi · ${formatIDR(summary.receivable)} perlu diterima`;

  const badge = document.getElementById("notif-badge");
  const unread = unreadNotifications(db.data, viewer.id).length;
  badge.hidden = unread === 0;
  badge.textContent = unread > 9 ? "9+" : String(unread);
}

function renderGroups() {
  const host = document.getElementById("group-list");
  const groups = userGroups(db.data, viewer.id, "active");
  document.getElementById("groups-meta").textContent = `${groups.length} grup sedang berjalan`;

  if (!groups.length) {
    host.innerHTML = `
      <div class="card card--tint" style="flex:1 0 100%; text-align:center; padding:24px">
        <p class="card__title">Belum ada grup aktif</p>
        <p class="card__meta" style="margin-top:4px">Buat grup pertamamu untuk mulai patungan.</p>
        <button class="btn btn--primary btn--sm" type="button" data-action="create-group" style="margin-top:12px">Buat grup</button>
      </div>`;
    hydrateIcons(host);
    return;
  }

  host.innerHTML = groups
    .map((group) => {
      const members = memberUsers(group.id);
      const expenses = activeExpenses(db.data, group.id);
      return `
        <button class="card card--clickable home-group" type="button" data-group-id="${group.id}" aria-label="Buka ringkasan grup ${escapeHtml(group.name)}">
          <span class="home-group__icon" style="--group-color:${group.color}">${iconSvg(group.icon || "users", { size: 24 })}</span>
          <span class="home-group__name">${escapeHtml(group.name)}</span>
          <span class="home-group__meta">${members.length} anggota · ${expenses.length} pengeluaran</span>
          <span class="home-group__avatars">${avatarStack(members.map((member) => member.name))}</span>
          <span class="home-group__bottom">
            <span class="home-group__label">Total</span>
            <strong class="home-group__amount">${formatIDR(group.total)}</strong>
          </span>
        </button>`;
    })
    .join("");
  hydrateIcons(host);
}

function activityCopy(activity) {
  const actor = activity.actor?.name ?? "Anggota";
  const group = activity.group?.name ?? "grup";
  switch (activity.type) {
    case "expense_created":
      return { icon: "receipt", title: `${actor} menambah pengeluaran`, meta: activity.params?.title ?? group };
    case "payment_submitted":
      return { icon: "upload", title: `${actor} mengirim bukti pembayaran`, meta: group };
    case "payment_approved":
      return { icon: "check-circle", title: `${actor} menyetujui pembayaran`, meta: group };
    case "payment_rejected":
      return { icon: "alert-circle", title: `${actor} menolak pembayaran`, meta: group };
    case "member_joined":
      return { icon: "user-plus", title: `${actor} bergabung ke grup`, meta: group };
    case "group_created":
      return { icon: "users", title: `${actor} membuat grup`, meta: group };
    case "group_completed":
      return { icon: "check-circle", title: `Grup ${group} selesai`, meta: "Semua tagihan lunas" };
    case "split_saved":
      return { icon: "divide", title: `${actor} menyimpan pembagian`, meta: activity.params?.title ?? group };
    default:
      return { icon: "history", title: "Aktivitas baru", meta: group };
  }
}

function renderActivities() {
  const host = document.getElementById("activity-list");
  const activities = recentActivities(db.data, viewer.id, 4);
  if (!activities.length) {
    host.innerHTML = `<div class="state state--empty" style="padding:24px"><p class="state__title" style="font-size:16px">Belum ada aktivitas</p><p class="state__text">Aktivitas grup akan muncul di sini.</p></div>`;
    return;
  }
  host.innerHTML = activities
    .map((activity) => {
      const copy = activityCopy(activity);
      const amount = Number(activity.params?.amount ?? 0);
      const positive = ["payment_submitted", "payment_approved"].includes(activity.type);
      return `
        <div class="activity-item">
          <span class="activity-item__icon">${iconSvg(copy.icon, { size: 20 })}</span>
          <span class="activity-item__body">
            <span class="activity-item__title">${escapeHtml(copy.title)}</span>
            <span class="activity-item__meta">${escapeHtml(copy.meta)} · ${relativeTime(activity.createdAt)}</span>
          </span>
          ${amount > 0 ? `<span class="activity-item__amount ${positive ? "is-positive" : "is-negative"}">${positive ? "+" : "−"}${formatIDR(amount)}</span>` : ""}
        </div>`;
    })
    .join("");
  hydrateIcons(host);
}

function renderAll() {
  renderUser(viewer);
  renderSummary();
  renderGroups();
  renderActivities();
  hydrateIcons(document);
}

function notificationBody() {
  const items = db.data.notifications
    .filter((notification) => notification.userId === viewer.id)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  if (!items.length) {
    return `<div class="state state--empty"><p class="state__title" style="font-size:18px">Belum ada notifikasi</p><p class="state__text">Kabar dari grup dan pembayaran akan muncul di sini.</p></div>`;
  }
  return `
    <div class="sheet-list">
      ${items.map((notification) => `
        <button class="notif-item ${notification.isRead ? "" : "is-unread"}" type="button" data-notif-id="${notification.id}">
          ${notification.isRead ? "" : '<span class="notif-item__dot" aria-hidden="true"></span>'}
          <span class="sheet-list__body">
            <span class="notif-item__title">${escapeHtml(notification.title)}</span>
            <span class="notif-item__body">${escapeHtml(notification.body)}</span>
            <span class="notif-item__body">${relativeTime(notification.createdAt)}</span>
          </span>
        </button>`).join("")}
    </div>`;
}

function openNotificationsSheet() {
  const items = db.data.notifications.filter((notification) => notification.userId === viewer.id);
  const unread = items.filter((notification) => !notification.isRead).length;
  const sheet = openSheet({
    title: "Notifikasi",
    body: notificationBody(),
    actions: unread
      ? [
          {
            label: "Tandai semua dibaca",
            variant: "secondary",
            onClick: () => {
              db.transaction((data) => {
                data.notifications
                  .filter((notification) => notification.userId === viewer.id)
                  .forEach((notification) => { notification.isRead = true; });
              });
              renderSummary();
              showToast("Semua notifikasi ditandai sudah dibaca.", { type: "success" });
            },
          },
          { label: "Tutup", variant: "primary" },
        ]
      : [{ label: "Tutup", variant: "primary" }],
  });

  sheet.root.querySelectorAll("[data-notif-id]").forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.dataset.notifId;
      const notification = db.find("notifications", id);
      if (notification && !notification.isRead) {
        db.update("notifications", id, { isRead: true });
        button.classList.remove("is-unread");
        button.querySelector(".notif-item__dot")?.remove();
        renderSummary();
        showToast("Notifikasi ditandai sudah dibaca.", { type: "success", duration: 2200 });
      }
    });
  });
}

function openHistorySheet() {
  const payments = db.data.payments
    .filter((payment) => payment.fromUserId === viewer.id || payment.toUserId === viewer.id)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  const body = payments.length
    ? `<div class="sheet-list">
        ${payments.map((payment) => {
          const incoming = payment.toUserId === viewer.id;
          const otherId = incoming ? payment.fromUserId : payment.toUserId;
          const other = db.data.users.find((user) => user.id === otherId);
          return `<div class="sheet-list__item">
            <span class="list-item__icon">${iconSvg(incoming ? "arrow-down-left" : "arrow-up-right", { size: 20 })}</span>
            <span class="sheet-list__body">
              <span class="sheet-list__title">${incoming ? "Masuk dari" : "Keluar ke"} ${escapeHtml(other?.name ?? "Pengguna")}</span>
              <span class="sheet-list__meta">${formatDateID(payment.createdAt)} · ${statusBadge(payment.status)}</span>
            </span>
            <strong class="money">${formatIDR(payment.amount)}</strong>
          </div>`;
        }).join("")}
      </div>`
    : `<div class="state state--empty"><p class="state__title" style="font-size:18px">Belum ada riwayat</p><p class="state__text">Pembayaran yang kamu kirim atau terima akan muncul di sini.</p></div>`;

  openSheet({ title: "Riwayat pembayaran", body, actions: [{ label: "Tutup", variant: "primary" }] });
}

function openProfileSheet() {
  const summary = dashboardSummary(db.data, viewer.id);
  const language = getStoredLanguage(safeStorage());
  const sheet = openSheet({
    title: "Profil",
    body: `
      <div class="sheet-account">
        ${avatarHtml(viewer.name, { size: "lg" })}
        <div>
          <p class="sheet-account__name">${escapeHtml(viewer.name)}</p>
          <p class="sheet-account__meta">${escapeHtml(viewer.email)}</p>
          <span class="badge badge--purple" style="margin-top:6px">${viewer.settings.language === "en" ? "English" : "Bahasa Indonesia"}</span>
        </div>
      </div>
      <div class="stat-grid" style="margin-top:14px">
        <div class="stat"><p class="stat__value">${summary.groupsActive}</p><p class="stat__label">Grup aktif</p></div>
        <div class="stat"><p class="stat__value">${summary.bills}</p><p class="stat__label">Tagihan</p></div>
        <div class="stat"><p class="stat__value">${summary.groupsCompleted}</p><p class="stat__label">Selesai</p></div>
      </div>
      <div class="sheet-list">
        <button class="sheet-list__item" type="button" data-sheet-language>
          ${iconSvg("globe", { size: 20 })}<span class="sheet-list__body"><span class="sheet-list__title">Bahasa</span><span class="sheet-list__meta">${language === "id" ? "Indonesia" : "English"} · ketuk untuk ganti</span></span>${iconSvg("chevron-right", { size: 18 })}
        </button>
        <button class="sheet-list__item" type="button" data-sheet-switch>
          ${iconSvg("users", { size: 20 })}<span class="sheet-list__body"><span class="sheet-list__title">Ganti akun demo</span><span class="sheet-list__meta">Uji peran anggota, payer, atau kreditor</span></span>${iconSvg("chevron-right", { size: 18 })}
        </button>
        <button class="sheet-list__item" type="button" data-sheet-reset>
          ${iconSvg("refresh", { size: 20 })}<span class="sheet-list__body"><span class="sheet-list__title">Reset data demo</span><span class="sheet-list__meta">Kembalikan seed awal dan keluar</span></span>${iconSvg("chevron-right", { size: 18 })}
        </button>
      </div>
      <p class="card__meta" style="margin-top:12px">Saldo tagihan: <strong>${formatIDR(summary.totalOutstanding)}</strong> · Piutang: <strong>${formatIDR(summary.receivable)}</strong></p>
    `,
    actions: [
      { label: "Keluar", variant: "danger", onClick: () => logout() },
      { label: "Tutup", variant: "outline" },
    ],
  });

  sheet.root.querySelector("[data-sheet-language]")?.addEventListener("click", () => {
    const next = getStoredLanguage(safeStorage()) === "id" ? "en" : "id";
    setLanguage(next, { storage: safeStorage() });
    showToast(next === "id" ? "Bahasa diubah ke Indonesia." : "Language changed to English.", { type: "success" });
    sheet.close();
  });

  sheet.root.querySelector("[data-sheet-switch]")?.addEventListener("click", () => {
    signOut({ storage: safeStorage() });
    location.href = "../auth/sign-in.html";
  });

  sheet.root.querySelector("[data-sheet-reset]")?.addEventListener("click", async () => {
    const confirmed = await confirmDialog({
      title: "Reset data demo?",
      message: "Semua perubahan lokal (grup, pengeluaran, pembayaran, password) akan dihapus dan diganti seed awal.",
      confirmLabel: "Reset data",
      danger: true,
    });
    if (!confirmed) return;
    try {
      await db.reset();
      signOut({ storage: safeStorage() });
      showToast("Data demo direset. Silakan masuk lagi.", { type: "success" });
      setTimeout(() => location.href = "../../index.html", 500);
    } catch (error) {
      showToast(error.message ?? "Gagal mereset data demo.", { type: "danger" });
    }
  });
}

function openGroupSheet(groupId) {
  const detail = groupDetail(db.data, groupId, viewer.id);
  if (!detail) {
    showToast("Grup tidak ditemukan.", { type: "danger" });
    return;
  }
  const { group, members, expenses, progress } = detail;
  const myBills = userBills(db.data, viewer.id, { includeSettled: true })
    .filter((row) => row.bill.groupId === groupId);
  const myTotal = myBills.reduce((sum, row) => sum + row.bill.payableAmount, 0);
  const body = `
    <div class="summary-card" style="background:linear-gradient(135deg,${group.color}22,#F4F0FF)">
      <p class="summary-card__label">${escapeHtml(group.name)}</p>
      <p class="summary-card__amount money">${formatIDR(groupTotal(db.data, groupId))}</p>
      <p class="card__meta">${members.length} anggota · ${progress.percent}% lunas</p>
    </div>
    <div class="progress" style="margin-top:14px">
      <div class="progress__meta"><span>Progres pembayaran</span><strong>${progress.percent}%</strong></div>
      <div class="progress__track"><div class="progress__bar" style="width:${progress.percent}%"></div></div>
    </div>
    <p class="field__label" style="margin-top:16px">Anggota</p>
    <div class="cluster" style="margin-top:6px;flex-wrap:wrap">${members.map((member) => avatarHtml(member.user?.name ?? "?" , { size: "sm" })).join("")}</div>
    <p class="field__label" style="margin-top:16px">Tagihanmu</p>
    <p class="money" style="font-size:24px;font-weight:700">${formatIDR(myTotal)}</p>
    <p class="card__meta">${myBills.length} tagihan di grup ini</p>
    <p class="field__label" style="margin-top:16px">Pengeluaran terbaru</p>
    <div class="sheet-list">
      ${expenses.slice(0, 3).map((expense) => `
        <div class="sheet-list__item">
          <span class="list-item__icon">${iconSvg("receipt", { size: 20 })}</span>
          <span class="sheet-list__body"><span class="sheet-list__title">${escapeHtml(expense.title)}</span><span class="sheet-list__meta">${formatDateID(expense.date)} · ${expense.splitMethod === "item" ? "Berbasis item" : expense.splitMethod === "custom" ? "Nominal khusus" : "Bagi rata"}</span></span>
          <strong class="money">${formatIDR(expense.totals.total)}</strong>
        </div>`).join("") || '<p class="card__meta">Belum ada pengeluaran.</p>'}
    </div>
  `;
  openSheet({
    title: "Ringkasan grup",
    body,
    actions: [{ label: "Tutup", variant: "primary" }],
  });
}

function openCreateGroupSheet() {
  const colors = ["#16A36A", "#8B70E8", "#B26A00"];
  const icons = ["users", "utensils", "house"];
  const sheet = openSheet({
    title: "Buat grup baru",
    body: `
      <form id="create-group-form" class="stack">
        <div class="field">
          <label class="field__label" for="group-name">Nama grup</label>
          <input class="input" id="group-name" name="name" placeholder="Contoh: Liburan ke Bali" maxlength="60" required>
        </div>
        <div class="field">
          <label class="field__label" for="group-desc">Deskripsi (opsional)</label>
          <input class="input" id="group-desc" name="description" placeholder="Makan, transport, penginapan…" maxlength="200">
        </div>
        <div class="field">
          <span class="field__label">Warna</span>
          <div class="cluster">
            ${colors.map((color, index) => `<label class="check color-option" style="min-height:36px"><input type="radio" name="color" value="${color}" ${index === 0 ? "checked" : ""}><span class="check__box" style="background:${color};border-color:${color}"></span></label>`).join("")}
          </div>
        </div>
        <div class="field">
          <span class="field__label">Ikon</span>
          <div class="cluster">
            ${icons.map((name, index) => `<label class="chip" style="cursor:pointer"><input type="radio" name="icon" value="${name}" ${index === 0 ? "checked" : ""} style="margin-right:4px"> ${name}</label>`).join("")}
          </div>
        </div>
      </form>
    `,
    actions: [
      { label: "Batal", variant: "outline" },
      {
        label: "Buat grup",
        variant: "primary",
        onClick: () => {
          const form = sheet.root.querySelector("#create-group-form");
          const name = form?.name.value.trim();
          if (!name) {
            showToast("Nama grup wajib diisi.", { type: "danger" });
            return false;
          }
          const description = form.description.value.trim();
          const color = form.color.value;
          const icon = form.icon.value;
          const now = new Date().toISOString();
          const groupId = createId("grp");
          const memberId = createId("mem");
          db.transaction((data) => {
            data.groups.push({
              id: groupId,
              name,
              description,
              color,
              icon,
              currency: "IDR",
              ownerId: viewer.id,
              status: "active",
              createdAt: now,
              updatedAt: now,
              completedAt: null,
            });
            data.members.push({
              id: memberId,
              groupId,
              userId: viewer.id,
              role: "owner",
              status: "active",
              joinedAt: now,
              invitedBy: null,
            });
            data.activities.push({
              id: createId("act"),
              groupId,
              actorUserId: viewer.id,
              type: "group_created",
              entityType: "group",
              entityId: groupId,
              summaryKey: "activity_group_created",
              params: { name },
              createdAt: now,
            });
          });
          renderAll();
          showToast(`Grup “${name}” dibuat.`, { type: "success" });
          return true;
        },
      },
    ],
  });
  hydrateIcons(sheet.root);
}

function openAddSheet() {
  openSheet({
    title: "Tambah pengeluaran",
    body: `
      <p class="card__meta">Pilih cara mencatat pengeluaran. Modul input lengkap (item, OCR, split bill) sedang disiapkan pada Phase 07.</p>
      <div class="sheet-list" style="margin-top:14px">
        <button class="sheet-list__item" type="button" data-add-manual>
          ${iconSvg("edit", { size: 20 })}<span class="sheet-list__body"><span class="sheet-list__title">Catat manual</span><span class="sheet-list__meta">Isi item dan biaya sendiri</span></span><span class="badge badge--neutral">Segera</span>
        </button>
        <button class="sheet-list__item" type="button" data-add-ocr>
          ${iconSvg("camera", { size: 20 })}<span class="sheet-list__body"><span class="sheet-list__title">Foto struk</span><span class="sheet-list__meta">Simulasi OCR</span></span><span class="badge badge--neutral">Segera</span>
        </button>
      </div>
    `,
    actions: [{ label: "Tutup", variant: "outline" }],
  }).root.querySelectorAll("[data-add-manual],[data-add-ocr]").forEach((button) => {
    button.addEventListener("click", () => {
      showToast("Modul pengeluaran hadir pada Phase 07.", { type: "info" });
    });
  });
}

async function logout() {
  const confirmed = await confirmDialog({
    title: "Keluar dari akun?",
    message: "Kamu bisa masuk lagi dengan akun demo kapan saja. Data tetap tersimpan di perangkat ini.",
    confirmLabel: "Keluar",
    danger: true,
  });
  if (!confirmed) return;
  signOut({ storage: safeStorage() });
  location.href = "../../index.html";
}

function wireActions() {
  mountBottomNav({ active: "home", base: ".." });

  document.addEventListener("click", (event) => {
    const action = event.target.closest("[data-action]")?.dataset.action;
    if (!action) return;
    if (action === "notifications") location.href = "../notifications/index.html";
    if (action === "history") location.href = "../payments/history.html";
    if (action === "create-group") location.href = "../groups/create.html";
    if (action === "groups-all") location.href = "../groups/index.html";
  });

  document.getElementById("group-list")?.addEventListener("click", (event) => {
    const card = event.target.closest("[data-group-id]");
    if (card) location.href = `../groups/detail.html?id=${card.dataset.groupId}`;
  });
}

async function boot() {
  try {
    await db.init();
  } catch (error) {
    showToast(error.message ?? "Data lokal tidak dapat dimuat.", { type: "danger", duration: 8000 });
    return;
  }
  const current = getCurrentUser(db, { storage: safeStorage() });
  if (!current) {
    const returnTo = encodeURIComponent(`${location.pathname}${location.search}`);
    location.replace(`../auth/sign-in.html?returnTo=${returnTo}`);
    return;
  }
  viewer = current.user;
  wireActions();
  renderAll();
}

boot();
