import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Database } from "../js/core/db.js";
import {
  dashboardSummary,
  groupCompletionChecklist,
  groupProgress,
  unreadNotifications,
  userBills,
} from "../js/services/selectors.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const seedFiles = {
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
    Object.entries(seedFiles).map(([collection, filename]) => [
      collection,
      JSON.parse(fs.readFileSync(path.join(root, "data", filename), "utf8")),
    ]),
  );

function makeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
}

test("real seed persists across a second database instance", async () => {
  const storage = makeStorage();
  let seedCalls = 0;
  const seedProvider = async () => {
    seedCalls += 1;
    return realSeed();
  };

  const first = new Database({ storage, seedProvider });
  await first.init();
  assert.equal(first.data.users.length, realSeed().users.length);
  assert.equal(first.data.expenses.length, realSeed().expenses.length);
  assert.equal(first.data.expense_allocations.length, 17);

  const second = new Database({ storage, seedProvider });
  await second.init();
  assert.equal(seedCalls, 1);
  assert.equal(second.data.groups.length, 3);
});

test("dashboard numbers come from the same seed", async () => {
  const storage = makeStorage();
  const db = new Database({ storage, seedProvider: async () => realSeed() });
  await db.init();

  const naya = dashboardSummary(db.data, "usr_naya");
  assert.deepEqual(naya, {
    totalOutstanding: 160153,
    pending: 0,
    rejected: 100000,
    unpaid: 60153,
    receivable: 45000,
    paid: 300000,
    groupsActive: 2,
    groupsCompleted: 1,
    bills: 2,
  });

  const raka = dashboardSummary(db.data, "usr_raka");
  assert.equal(raka.totalOutstanding, 45000);
  assert.equal(raka.pending, 45000);
  assert.equal(raka.receivable, 200000);
  assert.equal(raka.paid, 0);
  assert.equal(raka.groupsActive, 1);
  assert.equal(raka.groupsCompleted, 1);
});

test("group progress and completion guards are consistent", async () => {
  const storage = makeStorage();
  const db = new Database({ storage, seedProvider: async () => realSeed() });
  await db.init();

  assert.deepEqual(groupProgress(db.data, "grp_villa"), {
    total: 900000,
    verified: 900000,
    pending: 0,
    rejected: 0,
    unpaid: 0,
    outstanding: 0,
    percent: 100,
  });
  assert.equal(groupCompletionChecklist(db.data, "grp_villa").ok, true);
  assert.equal(groupCompletionChecklist(db.data, "grp_kantor").ok, false);
  assert.equal(groupProgress(db.data, "grp_kantor").percent, 9);
  assert.equal(groupProgress(db.data, "grp_bandung").percent, 38);
});

test("user bills and unread badges are derived, not hardcoded", async () => {
  const storage = makeStorage();
  const db = new Database({ storage, seedProvider: async () => realSeed() });
  await db.init();

  const nayaBills = userBills(db.data, "usr_naya");
  assert.equal(nayaBills.length, 2);
  assert.deepEqual(nayaBills.map((row) => row.bill.status).sort(), ["rejected", "unpaid"]);
  assert.equal(unreadNotifications(db.data, "usr_naya").length, 3);
  assert.equal(unreadNotifications(db.data, "usr_raka").length, 1);
});

test("reset restores the seed after local edits", async () => {
  const storage = makeStorage();
  let calls = 0;
  const db = new Database({
    storage,
    seedProvider: async () => {
      calls += 1;
      return realSeed();
    },
  });
  await db.init();
  db.update("users", "usr_naya", { name: "Nama Sementara" });
  assert.equal(db.find("users", "usr_naya").name, "Nama Sementara");

  await db.reset();
  assert.equal(calls, 2);
  assert.equal(db.find("users", "usr_naya").name, "Naya Putri");
  assert.equal(db.data.expenses.length, 6);
});
