/** PatunganYuk — local session management (simulation only). */

import { createId } from "../utils/id.js";

export const SESSION_KEY = "pyuk.session.v1";
const DEFAULT_TTL_DAYS = 7;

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
  storage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export function readSession(storage, now = new Date().toISOString()) {
  if (!storage) return null;
  const raw = storage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    const session = JSON.parse(raw);
    if (!isSessionValid(session, now)) {
      storage.removeItem(SESSION_KEY);
      return null;
    }
    return session;
  } catch {
    storage.removeItem(SESSION_KEY);
    return null;
  }
}

export function clearSession(storage) {
  storage?.removeItem(SESSION_KEY);
}
