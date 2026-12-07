/** PatunganYuk — local session management (simulation only). */

import { createId } from "../utils/id.js";

export const SESSION_KEY = "pyuk.session.v1";
const TAB_SESSION_KEY = "pyuk.tabSession.v1";
const DEFAULT_TTL_DAYS = 7;

function tabStorageFor(storage) {
  try {
    if (storage && globalThis.localStorage && storage === globalThis.localStorage && globalThis.sessionStorage) {
      return globalThis.sessionStorage;
    }
  } catch {
    // Ignore storage access errors in restricted contexts.
  }
  return null;
}

export class SessionError extends Error {
  constructor(message, code = "SESSION_ERROR") {
    super(message);
    this.name = "SessionError";
    this.code = code;
  }
}

export function createSession(userId, { now = new Date().toISOString(), ttlDays = DEFAULT_TTL_DAYS } = {}) {
  if (!userId) throw new SessionError("User tidak valid", "INVALID_USER");
  const issued = new Date(now);
  if (Number.isNaN(issued.getTime())) throw new SessionError("Waktu sesi tidak valid", "INVALID_TIME");
  const expiresAt = new Date(issued.getTime() + ttlDays * 86_400_000).toISOString();
  return {
    id: createId("ses"),
    userId,
    createdAt: issued.toISOString(),
    expiresAt,
  };
}

export function isSessionValid(session, now = new Date().toISOString()) {
  if (!session?.userId || !session?.expiresAt) return false;
  const expires = new Date(session.expiresAt).getTime();
  const current = new Date(now).getTime();
  return Number.isFinite(expires) && Number.isFinite(current) && expires > current;
}

export function saveSession(storage, session) {
  if (!storage) throw new SessionError("Storage tidak tersedia", "NO_STORAGE");
  const serialized = JSON.stringify(session);
  storage.setItem(SESSION_KEY, serialized);
  tabStorageFor(storage)?.setItem(TAB_SESSION_KEY, serialized);
  return session;
}

export function readSession(storage, now = new Date().toISOString()) {
  if (!storage) return null;
  const tabStorage = tabStorageFor(storage);
  const sharedRaw = storage.getItem(SESSION_KEY);
  if (!sharedRaw) {
    tabStorage?.removeItem(TAB_SESSION_KEY);
    return null;
  }
  const raw = tabStorage?.getItem(TAB_SESSION_KEY) ?? sharedRaw;
  try {
    const session = JSON.parse(raw);
    if (!isSessionValid(session, now)) {
      if (tabStorage?.getItem(TAB_SESSION_KEY)) tabStorage.removeItem(TAB_SESSION_KEY);
      if (raw === sharedRaw) storage.removeItem(SESSION_KEY);
      return null;
    }
    if (tabStorage && !tabStorage.getItem(TAB_SESSION_KEY)) {
      tabStorage.setItem(TAB_SESSION_KEY, JSON.stringify(session));
    }
    return session;
  } catch {
    tabStorage?.removeItem(TAB_SESSION_KEY);
    if (raw === sharedRaw) storage.removeItem(SESSION_KEY);
    return null;
  }
}

export function clearSession(storage) {
  storage?.removeItem(SESSION_KEY);
  tabStorageFor(storage)?.removeItem(TAB_SESSION_KEY);
}
