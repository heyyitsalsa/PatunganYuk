import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Database } from "../js/core/db.js";
import {
  changePassword,
  getCurrentUser,
  listDemoAccounts,
  requestPasswordReset,
  resetPassword,
  signIn,
  signOut,
  signUp,
  switchDemoAccount,
  updateSettings,
} from "../js/services/auth-service.js";
import {
  createSession,
  isSessionValid,
  readSession,
  saveSession,
  SESSION_KEY,
} from "../js/core/session.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const files = {
  users: "users.json",
  groups: "groups.json",
  members: "members.json",
  invitations: "invitations.json",
  expenses: "expenses.json",
  expense_items: "expense-items.json",
  item_allocations: "item-allocations.json",
  expense_allocations: "expense-allocations.json",
  payments: "payments.json",
  bank_accounts: "bank-accounts.json",
  notifications: "notifications.json",
  activities: "activities.json",
  split_drafts: "split-drafts.json",
  password_resets: "password-resets.json",
};
const realSeed = () =>
  Object.fromEntries(
    Object.entries(files).map(([collection, filename]) => [
      collection,
      JSON.parse(fs.readFileSync(path.join(root, "data", filename), "utf8")),
    ]),
  );

function makeStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
}

async function setup() {
  const storage = makeStorage();
  const db = new Database({ storage, seedProvider: async () => realSeed() });
  await db.init();
  return { db, storage };
}

const now = "2026-12-05T10:00:00.000Z";

test("signs in with a demo account and strips the password", async () => {
  const { db, storage } = await setup();
  const result = signIn(db, { email: "NAYA@DEMO.PATUNGANYUK.ID", password: "demo123" }, { storage, now });
  assert.equal(result.user.id, "usr_naya");
  assert.equal(result.user.password, undefined);
  assert.ok(result.session.id.startsWith("ses_"));
  assert.ok(storage.getItem(SESSION_KEY));
});

test("rejects wrong credentials without leaking which field failed", async () => {
  const { db, storage } = await setup();
  assert.throws(
    () => signIn(db, { email: "naya@demo.patunganyuk.id", password: "salah" }, { storage, now }),
    (error) => {
      assert.equal(error.code, "INVALID_CREDENTIALS");
      assert.match(error.message, /Email atau kata sandi/);
      return true;
    },
  );
});

test("signs up a new user and starts a session", async () => {
  const { db, storage } = await setup();
  const before = db.data.users.length;
  const result = signUp(
    db,
    { name: "Tari Baru", email: "tari@demo.patunganyuk.id", phone: "+6281200000099", password: "rahasia123" },
    { storage, now },
  );
  assert.ok(result.user.id.startsWith("usr_"));
  assert.equal(result.user.email, "tari@demo.patunganyuk.id");
  assert.equal(db.data.users.length, before + 1);
  assert.ok(getCurrentUser(db, { storage, now }));
});

test("rejects duplicate email and invalid signup data", async () => {
  const { db, storage } = await setup();
  assert.throws(
    () => signUp(db, { name: "Naya", email: "naya@demo.patunganyuk.id", password: "demo123" }, { storage, now }),
    /sudah terdaftar/,
  );
  assert.throws(
    () => signUp(db, { name: "X", email: "x@demo.id", password: "demo123" }, { storage, now }),
    /Nama/,
  );
  assert.throws(
    () => signUp(db, { name: "Valid", email: "not-an-email", password: "demo123" }, { storage, now }),
    /email/,
  );
  assert.throws(
    () => signUp(db, { name: "Valid", email: "valid@demo.id", password: "123" }, { storage, now }),
    /minimal 6/,
  );
});

test("expired sessions are cleared", () => {
  const storage = makeStorage();
  const session = createSession("usr_naya", { now, ttlDays: -1 });
  saveSession(storage, session);
  assert.equal(isSessionValid(session, now), false);
  assert.equal(readSession(storage, now), null);
  assert.equal(storage.getItem(SESSION_KEY), null);
});

test("logout clears the session, and demo switching replaces it", async () => {
  const { db, storage } = await setup();
  signIn(db, { email: "naya@demo.patunganyuk.id", password: "demo123" }, { storage, now });
  assert.equal(getCurrentUser(db, { storage, now }).user.id, "usr_naya");

  switchDemoAccount(db, "usr_raka", { storage, now });
  assert.equal(getCurrentUser(db, { storage, now }).user.id, "usr_raka");

  signOut({ storage });
  assert.equal(getCurrentUser(db, { storage, now }), null);
});

test("password reset is generic for unknown emails and works for known emails", async () => {
  const { db, storage } = await setup();
  const unknown = requestPasswordReset(db, "tidak-ada@demo.id", { now });
  assert.deepEqual(unknown, { sent: true, demoToken: null, expiresAt: null });

  const request = requestPasswordReset(db, "naya@demo.patunganyuk.id", { now });
  assert.ok(request.demoToken.startsWith("rst_"));
  resetPassword(db, { token: request.demoToken, password: "baru12345" }, { now });
  assert.equal(db.find("users", "usr_naya").password, "baru12345");

  assert.throws(
    () => resetPassword(db, { token: request.demoToken, password: "lagi12345" }, { now }),
    /sudah dipakai/,
  );
});

test("expired reset tokens are rejected", async () => {
  const { db } = await setup();
  const request = requestPasswordReset(db, "naya@demo.patunganyuk.id", { now });
  const later = "2026-12-05T12:00:00.000Z";
  assert.throws(
    () => resetPassword(db, { token: request.demoToken, password: "baru12345" }, { now: later }),
    /kedaluwarsa/,
  );
});

test("change password verifies the current password", async () => {
  const { db } = await setup();
  assert.throws(
    () => changePassword(db, "usr_naya", { currentPassword: "salah", newPassword: "baru12345" }, { now }),
    /tidak cocok/,
  );
  changePassword(db, "usr_naya", { currentPassword: "demo123", newPassword: "baru12345" }, { now });
  assert.equal(db.find("users", "usr_naya").password, "baru12345");
});

test("language preference persists and invalid language is rejected", async () => {
  const { db, storage } = await setup();
  signIn(db, { email: "naya@demo.patunganyuk.id", password: "demo123" }, { storage, now });
  updateSettings(db, "usr_naya", { language: "en" }, { now });
  assert.equal(db.find("users", "usr_naya").settings.language, "en");
  assert.throws(
    () => updateSettings(db, "usr_naya", { language: "fr" }, { now }),
    /tidak didukung/,
  );
});

test("account list exposes every seeded user without passwords", async () => {
  const { db } = await setup();
  const accounts = listDemoAccounts(db);
  assert.equal(accounts.length, db.data.users.length);
  assert.ok(accounts.every((account) => account.password === undefined));
});
