/** Group photo helpers: one data source + IndexedDB fallback. */
import { getCachedGroupAvatar, setCachedGroupAvatar } from "./avatar-cache.js";
import { getMediaUrl, compressImage, putMedia, validateImageFile } from "./media.js";
import { fileToAvatarDataUrl } from "./avatar.js";
import { createId } from "../utils/id.js";
import { escapeHtml } from "../utils/dom.js";
import { iconSvg } from "../components/icons.js";

export function groupAvatarSrc(group) {
  if (!group?.id) return null;
  return group.avatarDataUrl || getCachedGroupAvatar(group.id) || null;
}

export function groupAvatarContent(group, { iconSize = 24 } = {}) {
  const src = groupAvatarSrc(group);
  if (src) {
    return `<img src="${escapeHtml(src)}" alt="" loading="lazy" decoding="async">`;
  }
  return iconSvg(group?.icon || "users", { size: iconSize });
}

export function groupAvatarClass(group) {
  return groupAvatarSrc(group) ? "has-group-photo" : "";
}

export function renderGroupAvatarElement(element, group, { iconSize = 24 } = {}) {
  if (!element || !group) return;
  element.dataset.groupAvatar = group.id;
  element.classList.toggle("has-group-photo", Boolean(groupAvatarSrc(group)));
  element.innerHTML = groupAvatarContent(group, { iconSize });
}

export async function primeGroupAvatarCache(groups = [], root = null) {
  const list = Array.isArray(groups) ? groups : [];
  await Promise.all(
    list.map(async (group) => {
      if (!group?.id || group.avatarDataUrl || getCachedGroupAvatar(group.id) || !group.avatarMediaId) return;
      try {
        const url = await getMediaUrl(group.avatarMediaId);
        if (url) setCachedGroupAvatar(group.id, url);
      } catch {
        // Icon fallback.
      }
    }),
  );
  if (root) refreshGroupAvatarElements(root, list);
}

export function applyGroupAvatarUrl(groupId, url, root = document) {
  if (!groupId || !url) return;
  root.querySelectorAll(`[data-group-avatar="${CSS.escape(groupId)}"]`).forEach((element) => {
    element.classList.add("has-group-photo");
    element.innerHTML = `<img src="${escapeHtml(url)}" alt="" loading="lazy" decoding="async">`;
  });
}

export function refreshGroupAvatarElements(root = document, groups = []) {
  const byId = new Map(groups.map((group) => [group.id, group]));
  root.querySelectorAll("[data-group-avatar]").forEach((element) => {
    const group = byId.get(element.dataset.groupAvatar);
    const src = groupAvatarSrc(group);
    if (!src) return;
    element.classList.add("has-group-photo");
    element.innerHTML = `<img src="${escapeHtml(src)}" alt="" loading="lazy" decoding="async">`;
  });
}

export async function updateGroupAvatar(db, { groupId, file, userId, now = new Date().toISOString() }) {
  const group = db.find("groups", groupId);
  if (!group) throw new Error("Grup tidak ditemukan.");
  validateImageFile(file);
  const compressed = await compressImage(file, { maxSize: 512, quality: 0.84 });
  const avatarDataUrl = await fileToAvatarDataUrl(compressed, { maxSize: 256, quality: 0.82 });
  const mediaId = createId("med");
  await putMedia({
    id: mediaId,
    kind: "group_avatar",
    blob: compressed,
    mime: compressed.type || "image/jpeg",
    size: compressed.size,
    ownerUserId: userId,
    createdAt: now,
  });
  db.update("groups", groupId, {
    avatarMediaId: mediaId,
    avatarDataUrl,
    updatedAt: now,
  });
  setCachedGroupAvatar(groupId, avatarDataUrl);
  applyGroupAvatarUrl(groupId, avatarDataUrl);
  return { groupId, avatarDataUrl };
}
