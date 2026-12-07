import "../../js/app.js";
import { getDb, requireViewer, formatRelative, startRelativeTimeTicker, subscribeDb } from "../core/app-data.js";
import { mountTopbar } from "../components/shell.js";
import { confirmDialog } from "../components/modal.js";
import { showToast } from "../components/toast.js";
import { hydrateIcons, iconSvg } from "../components/icons.js";
import { avatarHtml, escapeHtml } from "../utils/dom.js";
import { createId } from "../utils/id.js";

let db;
let viewer;

function render() {
  const host = document.getElementById("invitation-list");
  const invitations = db.data.invitations
    .filter((invite) => invite.inviteeUserId === viewer.id && invite.status === "pending")
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  if (!invitations.length) {
    host.innerHTML = `<div class="state state--empty">
      <div class="state__icon">${iconSvg("mail", { size: 32 })}</div>
      <h1 class="state__title">Tidak ada undangan</h1>
      <p class="state__text">Undangan grup baru akan muncul di sini.</p>
      <div class="state__actions"><a class="btn btn--primary btn--block" href="index.html">Lihat grup saya</a></div>
    </div>`;
    hydrateIcons(host);
    return;
  }

  host.innerHTML = invitations.map((invite) => {
    const group = db.data.groups.find((row) => row.id === invite.groupId);
    const inviter = db.data.users.find((user) => user.id === invite.inviterId);
    return `<article class="invitation-card">
      <div class="invitation-card__head">
        ${avatarHtml(inviter?.name ?? "?", { size: "lg" })}
        <div class="invitation-card__body">
          <p class="invitation-card__title">${escapeHtml(group?.name ?? "Grup")}</p>
          <p class="invitation-card__meta">Diundang ${escapeHtml(inviter?.name ?? "seseorang")} · <span data-relative-time="${escapeHtml(invite.createdAt)}">${formatRelative(invite.createdAt)}</span></p>
          <p class="invitation-card__meta">${escapeHtml(invite.note || "Yuk gabung ke grup patungan ini.")}</p>
        </div>
      </div>
      <div class="invitation-card__actions">
        <button class="btn btn--outline" type="button" data-decline="${invite.id}">Tolak</button>
        <button class="btn btn--primary" type="button" data-accept="${invite.id}">Terima</button>
      </div>
    </article>`;
  }).join("");
  hydrateIcons(host);

  host.querySelectorAll("[data-accept]").forEach((button) => {
    button.addEventListener("click", () => acceptInvitation(button.dataset.accept));
  });
  host.querySelectorAll("[data-decline]").forEach((button) => {
    button.addEventListener("click", () => declineInvitation(button.dataset.decline));
  });
}

function acceptInvitation(id) {
  const invite = db.data.invitations.find((row) => row.id === id);
  if (!invite) return;
  const now = new Date().toISOString();
  const group = db.data.groups.find((row) => row.id === invite.groupId);
  db.transaction((data) => {
    const invitation = data.invitations.find((row) => row.id === id);
    invitation.status = "accepted";
    invitation.respondedAt = now;
    if (!data.members.some((member) => member.groupId === invite.groupId && member.userId === viewer.id)) {
      data.members.push({
        id: createId("mem"),
        groupId: invite.groupId,
        userId: viewer.id,
        role: "member",
        status: "active",
        joinedAt: now,
        invitedBy: invite.inviterId,
      });
    }
    data.activities.push({
      id: createId("act"),
      groupId: invite.groupId,
      actorUserId: viewer.id,
      type: "member_joined",
      entityType: "member",
      entityId: invite.groupId,
      summaryKey: "activity_member_joined",
      params: { name: viewer.name },
      createdAt: now,
    });
    data.notifications.push({
      id: createId("ntf"),
      userId: invite.inviterId,
      type: "invitation_accepted",
      titleKey: "invitation_accepted",
      bodyKey: "invitation_accepted_body",
      params: {},
      title: "Undangan diterima",
      body: `${viewer.name} bergabung ke ${group?.name ?? "grup"}.`,
      link: { page: "groups/detail", id: invite.groupId },
      groupId: invite.groupId,
      entityId: invite.groupId,
      isRead: false,
      actorUserId: viewer.id,
      createdAt: now,
    });
  });
  showToast("Kamu bergabung ke grup.", { type: "success" });
  setTimeout(() => location.href = `detail.html?id=${invite.groupId}`, 450);
}

async function declineInvitation(id) {
  const confirmed = await confirmDialog({
    title: "Tolak undangan?",
    message: "Kamu tidak akan bergabung ke grup ini. Pengundang akan melihat status ditolak.",
    confirmLabel: "Tolak undangan",
    danger: true,
  });
  if (!confirmed) return;
  const now = new Date().toISOString();
  db.transaction((data) => {
    const invite = data.invitations.find((row) => row.id === id);
    if (invite) {
      invite.status = "declined";
      invite.respondedAt = now;
    }
  });
  showToast("Undangan ditolak.", { type: "info" });
  render();
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  mountTopbar({ title: "Undangan Grup", backHref: "index.html" });
  render();
  startRelativeTimeTicker();
  subscribeDb(db, render);
}

boot();
