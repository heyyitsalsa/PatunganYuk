import "../../js/app.js";
import { getDb, requireViewer } from "../core/app-data.js";
import { mountTopbar } from "../components/shell.js";
import { openSheet } from "../components/sheet.js";
import { showToast } from "../components/toast.js";
import { hydrateIcons, iconSvg } from "../components/icons.js";
import { avatarHtml, escapeHtml } from "../utils/dom.js";
import { createId } from "../utils/id.js";
import { compressImage, putMedia, validateImageFile } from "../core/media.js";
import { fileToAvatarDataUrl } from "../core/avatar.js";
import { setCachedGroupAvatar } from "../core/avatar-cache.js";

let db;
let viewer;
let selectedMembers = [];
let avatarMediaId = null;
let avatarDataUrl = null;

function renderMembers() {
  const host = document.getElementById("member-list");
  const rows = [
    `<div class="member-row">
      ${avatarHtml(viewer.name, { size: "md", user: viewer })}
      <div class="member-row__body"><span class="member-row__name">${escapeHtml(viewer.name)} (Kamu)</span></div>
      <span class="badge badge--paid">Kamu</span>
    </div>`,
    ...selectedMembers.map((user) => `
      <div class="member-row">
        ${avatarHtml(user.name, { size: "md", user })}
        <div class="member-row__body"><span class="member-row__name">${escapeHtml(user.name)}</span></div>
        <button class="member-row__remove" type="button" data-remove-member="${user.id}" aria-label="Hapus ${escapeHtml(user.name)}">${iconSvg("x", { size: 16 })}</button>
      </div>`),
    `<button class="member-row member-row--placeholder" type="button" data-add-member-row aria-label="Tambah anggota">
      <span class="avatar avatar--md member-row__unknown" aria-hidden="true">?</span>
      <span class="member-row__body"><span class="member-row__name member-row__name--muted">Nama anggota</span></span>
      <span class="member-row__remove" aria-hidden="true">${iconSvg("x", { size: 16 })}</span>
    </button>`,
  ];
  host.innerHTML = rows.join("");
  document.getElementById("member-count").textContent = `${selectedMembers.length + 1} orang`;
  host.querySelectorAll("[data-remove-member]").forEach((button) => {
    button.addEventListener("click", () => {
      selectedMembers = selectedMembers.filter((user) => user.id !== button.dataset.removeMember);
      renderMembers();
    });
  });
  host.querySelector("[data-add-member-row]")?.addEventListener("click", openAddMember);
  hydrateIcons(host);
}

function openAddMember() {
  const selected = new Set(selectedMembers.map((user) => user.id));
  const candidates = db.data.users.filter((user) => user.id !== viewer.id);
  const body = `<div class="list">${candidates.map((user) => `
    <div class="list-item">
      ${avatarHtml(user.name, { size: "md", user })}
      <div class="list-item__body"><p class="list-item__title">${escapeHtml(user.name)}</p><p class="list-item__meta">${escapeHtml(user.email)}</p></div>
      <button class="btn btn--sm ${selected.has(user.id) ? "btn--secondary" : "btn--outline"}" type="button" data-add-user="${user.id}" ${selected.has(user.id) ? "disabled" : ""}>${selected.has(user.id) ? "Ditambahkan" : "Tambah"}</button>
    </div>`).join("")}</div>`;
  const sheet = openSheet({ title: "Tambah anggota", body, actions: [{ label: "Tutup", variant: "outline" }] });
  sheet.root.querySelectorAll("[data-add-user]").forEach((button) => {
    button.addEventListener("click", () => {
      const user = db.data.users.find((row) => row.id === button.dataset.addUser);
      if (!user) return;
      selectedMembers.push(user);
      renderMembers();
      sheet.close();
    });
  });
}

async function handleAvatar(file) {
  try {
    validateImageFile(file);
    const compressed = await compressImage(file, { maxSize: 512, quality: 0.84 });
    const id = createId("med");
    await putMedia({
      id,
      kind: "group_avatar",
      blob: compressed,
      mime: compressed.type || "image/jpeg",
      size: compressed.size,
      ownerUserId: viewer.id,
      createdAt: new Date().toISOString(),
    });
    avatarMediaId = id;
    avatarDataUrl = await fileToAvatarDataUrl(compressed, { maxSize: 256, quality: 0.82 });
    const host = document.getElementById("group-avatar");
    host.innerHTML = `<img src="${avatarDataUrl}" alt="Foto grup">`;
  } catch (error) {
    showToast(error.message ?? "Gagal mengunggah foto grup.", { type: "danger" });
  }
}

async function createGroup() {
  const error = document.querySelector("[data-form-error]");
  const title = document.getElementById("title").value.trim();
  if (!title) {
    error.textContent = "Judul grup wajib diisi.";
    error.classList.add("is-visible");
    document.getElementById("title").focus();
    return;
  }
  error.classList.remove("is-visible");
  const description = document.getElementById("description").value.trim();
  const now = new Date().toISOString();
  const groupId = createId("grp");
  const inviteCode = `${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const palette = ["#16A36A", "#8B70E8", "#B26A00"];
  const color = palette[Math.floor(Math.random() * palette.length)];

  db.transaction((data) => {
    data.groups.push({
      id: groupId,
      name: title,
      description,
      color,
      icon: "users",
      avatarMediaId,
      avatarDataUrl,
      inviteCode,
      currency: "IDR",
      ownerId: viewer.id,
      status: "active",
      createdAt: now,
      updatedAt: now,
      completedAt: null,
    });
    data.members.push({
      id: createId("mem"),
      groupId,
      userId: viewer.id,
      role: "owner",
      status: "active",
      joinedAt: now,
      invitedBy: null,
    });
    for (const user of selectedMembers) {
      data.members.push({
        id: createId("mem"),
        groupId,
        userId: user.id,
        role: "member",
        status: "active",
        joinedAt: now,
        invitedBy: viewer.id,
      });
      data.notifications.push({
        id: createId("ntf"),
        userId: user.id,
        type: "member_joined",
        titleKey: "member_joined",
        bodyKey: "member_joined_body",
        params: {},
        title: "Kamu ditambahkan ke grup",
        body: `${viewer.name} menambahkanmu ke ${title}.`,
        link: { page: "groups/detail", id: groupId },
        groupId,
        entityId: groupId,
        isRead: false,
        actorUserId: viewer.id,
        createdAt: now,
      });
    }
    data.activities.push({
      id: createId("act"),
      groupId,
      actorUserId: viewer.id,
      type: "group_created",
      entityType: "group",
      entityId: groupId,
      summaryKey: "activity_group_created",
      params: { name: title },
      createdAt: now,
    });
  });

  if (avatarDataUrl) setCachedGroupAvatar(groupId, avatarDataUrl);
  showToast("Grup berhasil dibuat.", { type: "success" });
  setTimeout(() => {
    location.href = `invitation.html?id=${groupId}`;
  }, 400);
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  mountTopbar({ title: "Buat Grup Baru" });
  hydrateIcons(document);
  renderMembers();

  document.getElementById("add-member").addEventListener("click", openAddMember);
  document.getElementById("pick-avatar").addEventListener("click", () => document.getElementById("avatar-input").click());
  document.getElementById("avatar-input").addEventListener("change", (event) => {
    const file = event.target.files?.[0];
    if (file) handleAvatar(file);
  });
  document.getElementById("description").addEventListener("input", (event) => {
    document.getElementById("desc-count").textContent = String(event.target.value.length);
  });
  document.getElementById("create-submit").addEventListener("click", createGroup);
}

boot();
