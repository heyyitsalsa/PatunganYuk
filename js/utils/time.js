/** Locale-aware relative timestamps with one shared, adaptive timer. */

let timer = null;

export function relativeParts(value, now = Date.now()) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const diffMs = Math.max(0, now - date.getTime());
  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 60) return { value: -seconds, unit: "second", seconds };
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return { value: -minutes, unit: "minute", seconds };
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return { value: -hours, unit: "hour", seconds };
  const days = Math.floor(hours / 24);
  return { value: -days, unit: "day", seconds };
}

export function formatRelativeTime(value, language = "id", now = Date.now()) {
  const parts = relativeParts(value, now);
  if (!parts) return "";
  if (parts.seconds < 1) return language === "en" ? "just now" : "baru saja";
  const locale = language === "en" ? "en" : "id";
  try {
    return new Intl.RelativeTimeFormat(locale, { numeric: "always", style: "long" }).format(parts.value, parts.unit);
  } catch {
    return "";
  }
}

function currentLanguage(root) {
  return root.documentElement?.lang === "en" ? "en" : "id";
}

function updateNodes(root) {
  const lang = currentLanguage(root.ownerDocument ?? document);
  let hasRecent = false;
  root.querySelectorAll("[data-relative-time]").forEach((node) => {
    const value = node.getAttribute("datetime") || node.dataset.relativeTime;
    if (!value) return;
    const parts = relativeParts(value);
    if (parts && parts.seconds < 60) hasRecent = true;
    node.textContent = formatRelativeTime(value, lang);
  });
  return hasRecent;
}

/**
 * Re-renders every `[data-relative-time]` element and keeps them fresh.
 * One timer is shared by the whole page; it runs every second only while a
 * recent (<60s) timestamp is visible, otherwise every 30 seconds.
 */
export function mountRelativeTimes(root = document) {
  if (!root?.querySelectorAll) return;
  const tick = () => {
    if (!document.contains(root) && root !== document) return;
    const hasRecent = updateNodes(root);
    clearTimeout(timer);
    timer = setTimeout(tick, hasRecent ? 1000 : 30000);
  };
  tick();
}

export function stopRelativeTimes() {
  clearTimeout(timer);
  timer = null;
}
