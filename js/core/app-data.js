/** Shared runtime access for internal pages. */
import { Database, DB_KEY } from "./db.js";
import { loadSeed } from "./seed.js";
import { primeAvatarCache } from "./avatar.js";
import { primeGroupAvatarCache } from "./group-avatar.js";
import { getCurrentUser } from "../services/auth-service.js";
import { formatRelativeTime } from "../utils/time.js";

let dbPromise = null;
let syncStarted = false;
let channel = null;
const tabId = `tab_${Math.random().toString(36).slice(2)}_${Date.now()}`;

function emitDataChanged(detail) {
  window.dispatchEvent(new CustomEvent("pyuk:data-changed", { detail }));
}

function startSync(db) {
  if (syncStarted) return;
  syncStarted = true;
  db.subscribe((detail) => {
    emitDataChanged(detail);
    if (detail.source === "local" && channel) {
      try {
        channel.postMessage({ type: "data-changed", tabId, updatedAt: detail.updatedAt });
      } catch {
        // BroadcastChannel can fail in private mode.
      }
    }
  });

  if ("BroadcastChannel" in globalThis) {
    try {
      channel = new BroadcastChannel("pyuk-sync-v1");
      channel.addEventListener("message", (event) => {
        if (event.data?.type !== "data-changed" || event.data.tabId === tabId) return;
        db.reloadFromStorage();
      });
    } catch {
      channel = null;
    }
  }

  window.addEventListener("storage", (event) => {
    if (event.key !== DB_KEY || !event.newValue) return;
    db.reloadFromStorage();
  });

  const refreshIfChanged = () => {
    if (document.visibilityState === "visible") db.reloadFromStorage();
  };
  document.addEventListener("visibilitychange", refreshIfChanged);
  window.addEventListener("focus", refreshIfChanged);
}

export function onDataChange(handler) {
  if (typeof handler !== "function") return () => {};
  const listener = (event) => handler(event.detail ?? {});
  window.addEventListener("pyuk:data-changed", listener);
  return () => window.removeEventListener("pyuk:data-changed", listener);
}

export function safeStorage() {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

export function getDb() {
  if (!dbPromise) {
    dbPromise = new Database({ storage: safeStorage(), seedProvider: loadSeed })
      .init()
      .then(async (db) => {
        startSync(db);
        await Promise.all([
          primeAvatarCache(db.data.users),
          primeGroupAvatarCache(db.data.groups),
        ]);
        return db;
      });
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
  return formatRelativeTime(value, language);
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
