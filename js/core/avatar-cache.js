/** In-memory cache for IndexedDB-backed avatars (object URLs). */
const urls = new Map();
const groupUrls = new Map();

export function getCachedAvatar(userId) {
  return userId ? urls.get(userId) ?? null : null;
}

export function setCachedAvatar(userId, url) {
  if (!userId || !url) return;
  urls.set(userId, url);
}

export function getCachedGroupAvatar(groupId) {
  return groupId ? groupUrls.get(groupId) ?? null : null;
}

export function setCachedGroupAvatar(groupId, url) {
  if (!groupId || !url) return;
  groupUrls.set(groupId, url);
}

export function clearCachedAvatars() {
  urls.clear();
  groupUrls.clear();
}
