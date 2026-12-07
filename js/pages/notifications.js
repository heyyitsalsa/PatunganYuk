import "../../js/app.js";
import { getDb, onDataChange, requireViewer, formatRelative } from "../core/app-data.js";
import { mountTopbar } from "../components/shell.js";
import { showToast } from "../components/toast.js";
import { hydrateIcons, iconSvg } from "../components/icons.js";
import { escapeHtml } from "../utils/dom.js";
import { mountRelativeTimes } from "../utils/time.js";

let db;
let viewer;

const TYPE_ICON = {
  invitation_received: "mail",
  invitation_accepted: "user-check",
  member_joined: "user-plus",
  expense_added: "receipt",
  bill_created: "receipt",
  payment_reminder: "bell",
  proof_submitted: "upload",
  payment_approved: "check-circle",
  payment_rejected: "alert-circle",
  group_completed: "check-circle",
};

function linkFor(notification) {
  if (notification.type === "invitation_received") return "../groups/invitations.html";
  if (notification.type === "bill_created") return "../payments/index.html";
  if (notification.type === "proof_submitted" && notification.entityId) {
    return `../payments/verify.html?payment=${notification.entityId}`;
  }
  if (["payment_approved", "payment_rejected"].includes(notification.type) && notification.entityId) {
    const payment = db.find("payments", notification.entityId);
    const billId = payment?.allocationIds?.[0];
    return `../payments/status.html?payment=${notification.entityId}${billId ? `&bill=${billId}` : ""}`;
  }
  if (notification.groupId) return `../groups/detail.html?id=${notification.groupId}`;
  return null;
}

function card(notification) {
  return `<button class="notif-card ${notification.isRead ? "is-read" : "is-unread"}" type="button" data-notif="${notification.id}">
    <span class="notif-card__icon notif-card__icon--${notification.type}">${iconSvg(TYPE_ICON[notification.type] ?? "bell", { size: 17 })}</span>
    <span class="notif-card__body">
      <span class="notif-card__title">${escapeHtml(notification.title)}</span>
      <span class="notif-card__text">${escapeHtml(notification.body)}</span>
      <span class="notif-card__time"><time datetime="${escapeHtml(notification.createdAt)}" data-relative-time>${formatRelative(notification.createdAt, document.documentElement.lang)}</time></span>
    </span>
    ${notification.isRead ? "" : '<span class="notif-card__dot" aria-hidden="true"></span>'}
  </button>`;
}

function render() {
  const host = document.getElementById("notification-list");
  const items = db.data.notifications
    .filter((notification) => notification.userId === viewer.id)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  if (!items.length) {
    host.innerHTML = `<div class="state state--empty notif-empty"><div class="state__icon">${iconSvg("bell", { size: 30 })}</div><h1 class="state__title">Belum ada notifikasi</h1><p class="state__text">Kabar undangan, tagihan, dan pembayaran akan muncul di sini.</p><div class="state__actions"><a class="btn btn--primary btn--block" href="../home/index.html">Kembali ke Beranda</a></div></div>`;
    return;
  }
  const unread = items.filter((item) => !item.isRead);
  const read = items.filter((item) => item.isRead);
  host.innerHTML = `
    ${unread.length ? `<p class="notif-section-title">Baru</p><div class="notif-list">${unread.map(card).join("")}</div>` : ""}
    ${read.length ? `<p class="notif-section-title">Sebelumnya</p><div class="notif-list">${read.map(card).join("")}</div>` : ""}`;
  hydrateIcons(host);
  mountRelativeTimes(host);

  host.querySelectorAll("[data-notif]").forEach((button) => {
    button.addEventListener("click", () => {
      const notification = db.find("notifications", button.dataset.notif);
      if (!notification) return;
      if (!notification.isRead) {
        db.update("notifications", notification.id, { isRead: true });
        render();
      }
      const link = linkFor(notification);
      if (link) setTimeout(() => location.href = link, 150);
    });
  });
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  const unread = db.data.notifications.filter((notification) => notification.userId === viewer.id && !notification.isRead).length;
  mountTopbar({
    title: "Notifikasi",
    backHref: "../home/index.html",
    action: unread
      ? `<button class="btn btn--icon" type="button" id="mark-all" aria-label="Tandai semua sudah dibaca"><span data-icon="check" data-icon-size="18"></span></button>`
      : "",
  });
  render();
  onDataChange(() => render());
  document.getElementById("mark-all")?.addEventListener("click", () => {
    db.transaction((data) => {
      data.notifications.filter((notification) => notification.userId === viewer.id).forEach((notification) => { notification.isRead = true; });
    });
    showToast("Semua notifikasi ditandai sudah dibaca.", { type: "success" });
    render();
    const action = document.querySelector(".topbar__action");
    if (action) action.innerHTML = "";
  });
}

boot();
