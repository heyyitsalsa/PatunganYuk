import "../../js/app.js";
import { getDb, requireViewer } from "../core/app-data.js";
import { mountTopbar } from "../components/shell.js";
import { showToast } from "../components/toast.js";
import { updateProfile } from "../services/auth-service.js";
import { hydrateIcons } from "../components/icons.js";
import { getMediaUrl, compressImage, putMedia, validateImageFile } from "../core/media.js";
import { createId } from "../utils/id.js";
import { avatarInnerHtml, avatarSrc } from "../utils/dom.js";
import { enhanceDateInputs } from "../utils/date-field.js";
import { fileToAvatarDataUrl, publishAvatarChange } from "../core/avatar.js";

let db;
let viewer;
let avatarMediaId = null;
let newAvatarBlob = null;

async function renderAvatar() {
  const host = document.getElementById("edit-avatar");
  host.style.setProperty("--avatar-bg", "#F0ECFF");
  host.style.setProperty("--avatar-fg", viewer.avatarColor || "#6850C5");
  host.dataset.avatarUser = viewer.id;
  if (newAvatarBlob) {
    host.innerHTML = `<img src="${URL.createObjectURL(newAvatarBlob)}" alt="Foto profil baru" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
    return;
  }
  let url = avatarSrc(viewer);
  if (!url && avatarMediaId) {
    try {
      url = await getMediaUrl(avatarMediaId);
    } catch {
      // fallback
    }
  }
  if (url) {
    host.innerHTML = `<img src="${url}" alt="Foto profil" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
    return;
  }
  host.innerHTML = avatarInnerHtml(viewer.name, { user: viewer });
  host.style.display = "grid";
  host.style.placeItems = "center";
  host.style.fontSize = "30px";
  host.style.fontWeight = "700";
}

async function save() {
  const error = document.querySelector("[data-form-error]");
  const name = document.getElementById("edit-name").value.trim();
  const phone = document.getElementById("edit-phone").value.trim();
  const birthDate = document.getElementById("edit-birth").value;
  try {
    if (name.length < 2) throw new Error("Nama minimal 2 karakter.");
    let mediaId = avatarMediaId;
    let avatarDataUrl = viewer.avatarDataUrl ?? null;
    if (newAvatarBlob) {
      mediaId = createId("med");
      await putMedia({
        id: mediaId,
        kind: "avatar",
        blob: newAvatarBlob,
        mime: newAvatarBlob.type || "image/jpeg",
        size: newAvatarBlob.size,
        ownerUserId: viewer.id,
        createdAt: new Date().toISOString(),
      });
      avatarDataUrl = await fileToAvatarDataUrl(newAvatarBlob, { maxSize: 256, quality: 0.82 });
    }
    updateProfile(db, viewer.id, { name, phone, avatarMediaId: mediaId, avatarDataUrl });
    db.update("users", viewer.id, { birthDate });
    viewer = { ...viewer, name, phone, avatarMediaId: mediaId, avatarDataUrl, birthDate };
    if (avatarDataUrl) publishAvatarChange(viewer.id, avatarDataUrl);
    showToast("Profil berhasil disimpan.", { type: "success" });
    setTimeout(() => location.href = "index.html", 450);
  } catch (err) {
    error.textContent = err.message;
    error.classList.add("is-visible");
  }
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  mountTopbar({
    title: "Edit Profil",
    backHref: "index.html",
    action: `<button class="link" type="button" id="save-profile" style="font-size:11px">Simpan</button>`,
  });
  hydrateIcons(document);
  avatarMediaId = viewer.avatarMediaId ?? null;
  document.getElementById("edit-name").value = viewer.name;
  document.getElementById("edit-email").value = viewer.email;
  document.getElementById("edit-phone").value = viewer.phone ?? "";
  document.getElementById("edit-birth").value = viewer.birthDate ?? "";
  enhanceDateInputs();
  await renderAvatar();

  document.getElementById("pick-avatar").addEventListener("click", () => document.getElementById("avatar-input").click());
  document.getElementById("avatar-input").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      validateImageFile(file);
      newAvatarBlob = await compressImage(file, { maxSize: 512, quality: 0.84 });
      await renderAvatar();
    } catch (error) {
      showToast(error.message ?? "Foto tidak valid.", { type: "danger" });
    }
  });
  document.getElementById("save-profile").addEventListener("click", save);
}

boot();
