/** Profile photo helpers: IndexedDB media + synchronous data URL for UI. */
import { getCachedAvatar, setCachedAvatar } from "./avatar-cache.js";
import { getMediaUrl, compressImage } from "./media.js";
import { applyAvatarUrl, refreshAvatarElements } from "../utils/dom.js";

export async function primeAvatarCache(users = [], root = null) {
  const list = Array.isArray(users) ? users : [];
  await Promise.all(
    list.map(async (user) => {
      if (!user?.id || user.avatarDataUrl || getCachedAvatar(user.id) || !user.avatarMediaId) return;
      try {
        const url = await getMediaUrl(user.avatarMediaId);
        if (url) setCachedAvatar(user.id, url);
      } catch {
        // Initials remain the fallback.
      }
    }),
  );
  if (root) refreshAvatarElements(root, list);
}

export async function fileToAvatarDataUrl(file, { maxSize = 256, quality = 0.82 } = {}) {
  const compressed = await compressImage(file, { maxSize, quality });
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Gagal membaca foto profil."));
    reader.readAsDataURL(compressed);
  });
}

export function publishAvatarChange(userId, avatarDataUrl) {
  if (!userId || !avatarDataUrl) return;
  setCachedAvatar(userId, avatarDataUrl);
  applyAvatarUrl(userId, avatarDataUrl);
  window.dispatchEvent(
    new CustomEvent("pyuk:avatar-changed", { detail: { userId, avatarDataUrl } }),
  );
}
