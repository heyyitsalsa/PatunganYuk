/**
 * PatunganYuk — simulated authentication.
 * Passwords are demo-only and must never be reused in production.
 */

import {
  clearSession,
  createSession,
  readSession,
  saveSession,
} from "../core/session.js";
import { createId } from "../utils/id.js";
import { nowIso } from "../utils/date.js";
import {
  isEmail,
  isPhone,
  normalizeEmail,
  validatePassword,
} from "../utils/validation.js";

export class AuthError extends Error {
  constructor(message, code = "AUTH_ERROR") {
    super(message);
    this.name = "AuthError";
    this.code = code;
  }
}

const DEFAULT_SETTINGS = {
  language: "id",
  notifications: { invitations: true, expenses: true, payments: true, reminders: true },
  currency: "IDR",
};

export function toPublicUser(user) {
  if (!user) return null;
  const { password, ...safe } = user;
  return safe;
}

function requireUser(db, userId) {
  const user = db.find("users", userId);
  if (!user) throw new AuthError("Akun tidak ditemukan", "USER_NOT_FOUND");
  return user;
}

export function listDemoAccounts(db) {
  return db.data.users.map((user) => {
    const memberships = db.data.members.filter(
      (member) => member.userId === user.id && member.status === "active",
    );
    const ownerOf = db.data.groups.filter(
      (group) => group.ownerId === user.id && group.status === "active",
    ).length;
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      avatarColor: user.avatarColor,
      groupCount: memberships.length,
      ownerOf,
    };
  });
}

export function signIn(db, { email, password }, { storage = globalThis.localStorage, now = nowIso() } = {}) {
  const normalized = normalizeEmail(email);
  const user = db.findUserByEmail(normalized);
  if (!user || user.password !== String(password ?? "")) {
    throw new AuthError("Email atau kata sandi salah", "INVALID_CREDENTIALS");
  }
  const session = createSession(user.id, { now });
  saveSession(storage, session);
  return { user: toPublicUser(user), session };
}

export function signUp(
  db,
  { name, email, phone = "", password },
  { storage = globalThis.localStorage, now = nowIso() } = {},
) {
  const cleanName = String(name ?? "").trim();
  if (cleanName.length < 2 || cleanName.length > 60) {
    throw new AuthError("Nama harus 2–60 karakter", "INVALID_NAME");
  }
  if (!isEmail(email)) throw new AuthError("Format email tidak valid", "INVALID_EMAIL");
  if (phone && !isPhone(phone)) throw new AuthError("Format nomor telepon tidak valid", "INVALID_PHONE");
  const passwordCheck = validatePassword(password);
  if (!passwordCheck.ok) throw new AuthError(passwordCheck.message, "INVALID_PASSWORD");

  const normalized = normalizeEmail(email);
  if (db.findUserByEmail(normalized)) {
    throw new AuthError("Email sudah terdaftar", "EMAIL_TAKEN");
  }

  const user = {
    id: createId("usr"),
    name: cleanName,
    email: normalized,
    phone: String(phone ?? "").trim(),
    password: String(password),
    avatarMediaId: null,
    avatarDataUrl: null,
    avatarColor: "#7840B8",
    settings: structuredClone(DEFAULT_SETTINGS),
    createdAt: now,
    updatedAt: now,
  };
  db.insert("users", user);

  const session = createSession(user.id, { now });
  saveSession(storage, session);
  return { user: toPublicUser(user), session };
}

export function getCurrentUser(
  db,
  { storage = globalThis.localStorage, now = nowIso() } = {},
) {
  const session = readSession(storage, now);
  if (!session) return null;
  const user = db.find("users", session.userId);
  if (!user) {
    clearSession(storage);
    return null;
  }
  return { user: toPublicUser(user), session };
}

export function signOut({ storage = globalThis.localStorage } = {}) {
  clearSession(storage);
}

export function switchDemoAccount(
  db,
  userId,
  { storage = globalThis.localStorage, now = nowIso() } = {},
) {
  requireUser(db, userId);
  const session = createSession(userId, { now });
  saveSession(storage, session);
  return { user: toPublicUser(db.find("users", userId)), session };
}

export function requestPasswordReset(
  db,
  email,
  { now = nowIso(), tokenTtlMinutes = 60 } = {},
) {
  const user = db.findUserByEmail(email);
  if (!user) {
    // Generic response prevents account enumeration.
    return { sent: true, demoToken: null, expiresAt: null };
  }
  const token = createId("rst");
  const expiresAt = new Date(new Date(now).getTime() + tokenTtlMinutes * 60_000).toISOString();
  db.insert("password_resets", {
    id: token,
    userId: user.id,
    token,
    expiresAt,
    usedAt: null,
    createdAt: now,
  });
  return { sent: true, demoToken: token, expiresAt };
}

export function resetPassword(
  db,
  { token, password },
  { now = nowIso() } = {},
) {
  const check = validatePassword(password);
  if (!check.ok) throw new AuthError(check.message, "INVALID_PASSWORD");
  const reset = db.find("password_resets", token);
  if (!reset || reset.usedAt) {
    throw new AuthError("Tautan reset tidak valid atau sudah dipakai", "INVALID_TOKEN");
  }
  if (new Date(reset.expiresAt).getTime() <= new Date(now).getTime()) {
    throw new AuthError("Tautan reset sudah kedaluwarsa", "EXPIRED_TOKEN");
  }
  requireUser(db, reset.userId);

  db.transaction((data, envelope) => {
    const user = data.users.find((row) => row.id === reset.userId);
    user.password = String(password);
    user.updatedAt = now;
    const resetRow = data.password_resets.find((row) => row.id === reset.id);
    resetRow.usedAt = now;
    envelope.updatedAt = now;
  });
  return true;
}

export function changePassword(
  db,
  userId,
  { currentPassword, newPassword },
  { now = nowIso() } = {},
) {
  const user = requireUser(db, userId);
  if (user.password !== String(currentPassword ?? "")) {
    throw new AuthError("Kata sandi saat ini tidak cocok", "WRONG_PASSWORD");
  }
  const check = validatePassword(newPassword);
  if (!check.ok) throw new AuthError(check.message, "INVALID_PASSWORD");
  return db.update("users", userId, { password: String(newPassword), updatedAt: now });
}

export function updateProfile(db, userId, patch, { now = nowIso() } = {}) {
  const user = requireUser(db, userId);
  const next = {};
  if (patch.name !== undefined) {
    const name = String(patch.name).trim();
    if (name.length < 2 || name.length > 60) throw new AuthError("Nama harus 2–60 karakter", "INVALID_NAME");
    next.name = name;
  }
  if (patch.phone !== undefined) {
    if (patch.phone && !isPhone(patch.phone)) throw new AuthError("Nomor telepon tidak valid", "INVALID_PHONE");
    next.phone = String(patch.phone).trim();
  }
  if (patch.avatarMediaId !== undefined) next.avatarMediaId = patch.avatarMediaId;
  if (patch.avatarDataUrl !== undefined) {
    const value = String(patch.avatarDataUrl ?? "");
    if (value && !value.startsWith("data:image/")) throw new AuthError("Foto profil tidak valid", "INVALID_AVATAR");
    next.avatarDataUrl = value;
  }
  return db.update("users", userId, { ...next, updatedAt: now });
}

export function updateSettings(db, userId, patch, { now = nowIso() } = {}) {
  const user = requireUser(db, userId);
  const settings = { ...user.settings, ...patch };
  if (!["id", "en"].includes(settings.language)) {
    throw new AuthError("Bahasa tidak didukung", "INVALID_LANGUAGE");
  }
  settings.notifications = { ...user.settings.notifications, ...(patch.notifications ?? {}) };
  return db.update("users", userId, { settings, updatedAt: now });
}
