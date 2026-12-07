/** Shared runtime access for internal pages. */
import { Database } from "./db.js";
import { loadSeed } from "./seed.js";
import { getCurrentUser } from "../services/auth-service.js";

let dbPromise = null;

export function safeStorage() {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

export function getDb() {
  if (!dbPromise) {
    dbPromise = new Database({ storage: safeStorage(), seedProvider: loadSeed }).init();
  }
  return dbPromise;
}

export function getViewer(db) {
  const current = getCurrentUser(db, { storage: safeStorage() });
  return current?.user ?? null;
}

export function requireViewer(db, returnTo = location.pathname + location.search) {
  const viewer = getViewer(db);
  if (!viewer) {
    location.replace(`../auth/sign-in.html?returnTo=${encodeURIComponent(returnTo)}`);
    return null;
  }
  return viewer;
}

export function query(name, fallback = null) {
  return new URLSearchParams(location.search).get(name) ?? fallback;
}

export function go(path) {
  location.href = path;
}

export function formatRelative(value, language = "id") {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const diffMs = date.getTime() - Date.now();
  const absMs = Math.abs(diffMs);
  const sign = diffMs <= 0 ? -1 : 1;
  if (absMs < 60_000) {
    const seconds = Math.max(1, Math.floor(absMs / 1000));
    return new Intl.RelativeTimeFormat(language, { numeric: "always" }).format(sign * seconds, "second");
  }
  const formatter = new Intl.RelativeTimeFormat(language, { numeric: "auto" });
  const minutes = sign * Math.floor(absMs / 60_000);
  if (Math.abs(minutes) < 60) return formatter.format(minutes, "minute");
  const hours = sign * Math.floor(absMs / 3_600_000);
  if (Math.abs(hours) < 24) return formatter.format(hours, "hour");
  const days = sign * Math.floor(absMs / 86_400_000);
  if (Math.abs(days) <= 7) return formatter.format(days, "day");
  return new Intl.DateTimeFormat(language, { day: "numeric", month: "short", year: "numeric" }).format(date);
}

let relativeTickerStarted = false;

export function updateRelativeTimes(root = document, language = "id") {
  root.querySelectorAll("[data-relative-time]").forEach((node) => {
    const value = node.dataset.relativeTime;
    if (!value) return;
    const prefix = node.dataset.relativePrefix ?? "";
    const text = formatRelative(value, language);
    node.textContent = prefix ? `${prefix}${text}` : text;
  });
}

export function startRelativeTimeTicker(language = "id") {
  if (relativeTickerStarted || typeof window === "undefined") return;
  relativeTickerStarted = true;
  window.setInterval(() => {
    if (!document.hidden) updateRelativeTimes(document, language);
  }, 1000);
}

export function subscribeDb(db, onChange) {
  if (!db || typeof onChange !== "function") return () => {};
  const unsub = db.subscribe((_instance, source) => {
    if (source === "external") onChange(db);
  });
  const syncNow = () => {
    db.reloadFromStorage();
  };
  const onVisible = () => {
    if (!document.hidden) syncNow();
  };
  window.addEventListener("focus", syncNow);
  window.addEventListener("pageshow", syncNow);
  document.addEventListener("visibilitychange", onVisible);
  return () => {
    unsub();
    window.removeEventListener("focus", syncNow);
    window.removeEventListener("pageshow", syncNow);
    document.removeEventListener("visibilitychange", onVisible);
  };
}

export function badgeFor(status) {
  const map = {
    unpaid: ["badge--unpaid", "Belum Bayar"],
    pending: ["badge--pending", "Menunggu Verifikasi"],
    verified: ["badge--paid", "Sudah Bayar"],
    rejected: ["badge--rejected", "Ditolak"],
  };
  const [className, label] = map[status] ?? map.unpaid;
  return `<span class="badge ${className}">${label}</span>`;
}

export function avatarFor(name, size = "md") {
  return `<span class="avatar avatar--${size}" style="--avatar-bg:#F0FAF5;--avatar-fg:#087C4C" aria-hidden="true">${String(name ?? "?")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()}</span>`;
}
