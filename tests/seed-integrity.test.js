import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  COLLECTIONS,
  createEnvelope,
  validateEnvelope,
  validateReferences,
} from "../js/core/db.js";
import { sum } from "../js/utils/money.js";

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

function readData() {
  return Object.fromEntries(
    Object.entries(files).map(([collection, filename]) => [
      collection,
      JSON.parse(fs.readFileSync(path.join(root, "data", filename), "utf8")),
    ]),
  );
}

const data = readData();
const envelope = createEnvelope(data);

test("seed envelope and references are valid", () => {
  assert.equal(validateEnvelope(envelope), true);
  assert.deepEqual(validateReferences(data), []);
  for (const collection of COLLECTIONS) {
    assert.ok(Array.isArray(data[collection]), `${collection} harus array`);
  }
});

test("every finalized expense allocation sums to its total", () => {
  for (const expense of data.expenses.filter((row) => row.splitStatus === "final")) {
    const bills = data.expense_allocations.filter((bill) => bill.expenseId === expense.id);
    assert.equal(
      sum(bills.map((bill) => bill.amount)),
      expense.totals.total,
      `${expense.id} amount mismatch`,
    );
    const payerBill = bills.find((bill) => bill.isPayerAllocation);
    const payerConsumption = payerBill?.amount ?? 0;
    assert.equal(
      sum(bills.map((bill) => bill.payableAmount)),
      expense.totals.total - payerConsumption,
      `${expense.id} payable mismatch`,
    );
  }
});

test("every item is fully allocated and line totals match", () => {
  const items = new Map(data.expense_items.map((item) => [item.id, item]));
  const finalized = new Set(
    data.expenses
      .filter((expense) => expense.splitStatus === "final" && expense.splitMethod === "item")
      .map((expense) => expense.id),
  );
  const groups = new Map();
  for (const allocation of data.item_allocations) {
    const key = `${allocation.expenseId}::${allocation.itemId}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(allocation);
  }

  for (const item of data.expense_items) {
    if (!finalized.has(item.expenseId)) continue;
    const rows = groups.get(`${item.expenseId}::${item.id}`) ?? [];
    let quantityUnits = 0;
    const sharedBlocks = new Map();
    for (const row of rows) {
      if (row.mode === "quantity") quantityUnits += row.units;
      else {
        if (!sharedBlocks.has(row.shareGroupId)) sharedBlocks.set(row.shareGroupId, row.units);
        assert.equal(sharedBlocks.get(row.shareGroupId), row.units, "shared block units differ");
      }
    }
    const allocatedUnits = quantityUnits + sum([...sharedBlocks.values()]);
    assert.equal(allocatedUnits, item.qty, `${item.id} is not fully allocated`);
    assert.equal(sum(rows.map((row) => row.amount)), item.lineTotal, `${item.id} amount mismatch`);
    assert.ok(items.has(item.id));
  }
});

test("payments match their bills and are counted once", () => {
  for (const payment of data.payments) {
    const bills = payment.allocationIds.map((id) =>
      data.expense_allocations.find((bill) => bill.id === id),
    );
    assert.ok(bills.every(Boolean), `${payment.id} has a missing bill`);
    assert.equal(sum(bills.map((bill) => bill.payableAmount)), payment.amount);
    for (const bill of bills) {
      assert.equal(bill.currentPaymentId, payment.id);
      assert.equal(bill.status, payment.status);
      assert.equal(bill.paidAmount, payment.status === "verified" ? bill.payableAmount : 0);
      assert.equal(bill.payerUserId, payment.toUserId);
    }
  }
});

test("a bill has at most one active pending payment", () => {
  const pending = new Map();
  for (const payment of data.payments.filter((row) => row.status === "pending")) {
    for (const allocationId of payment.allocationIds) {
      assert.equal(pending.has(allocationId), false, `${allocationId} has two pending payments`);
      pending.set(allocationId, payment.id);
    }
  }
});

test("completed groups have no outstanding bills or drafts", () => {
  for (const group of data.groups.filter((row) => row.status === "completed")) {
    const expenses = data.expenses.filter(
      (expense) => expense.groupId === group.id && !expense.deletedAt,
    );
    assert.ok(expenses.every((expense) => expense.splitStatus === "final"));
    const bills = data.expense_allocations.filter((bill) => bill.groupId === group.id);
    assert.ok(
      bills.filter((bill) => bill.payableAmount > 0).every((bill) => bill.status === "verified"),
      `${group.id} still has outstanding bills`,
    );
  }
});

test("draft expenses have no allocations or payments", () => {
  for (const expense of data.expenses.filter((row) => row.splitStatus === "draft")) {
    assert.equal(
      data.expense_allocations.filter((bill) => bill.expenseId === expense.id).length,
      0,
      `${expense.id} draft must not create bills`,
    );
    assert.equal(
      data.payments.filter((payment) => payment.expenseId === expense.id).length,
      0,
      `${expense.id} draft must not create payments`,
    );
  }
});

test("every active member has a unique user per group and an owner", () => {
  const groups = new Map();
  for (const member of data.members) {
    const key = `${member.groupId}::${member.userId}`;
    assert.equal(groups.has(key), false, `duplicate member ${key}`);
    groups.set(key, member);
  }
  for (const group of data.groups) {
    const members = data.members.filter(
      (member) => member.groupId === group.id && member.status === "active",
    );
    assert.equal(
      members.filter((member) => member.role === "owner").length,
      1,
      `${group.id} must have exactly one owner`,
    );
    assert.ok(members.some((member) => member.userId === group.ownerId));
  }
});

test("pending invitations do not target active members", () => {
  for (const invitation of data.invitations.filter((row) => row.status === "pending")) {
    const alreadyMember = data.members.some(
      (member) =>
        member.groupId === invitation.groupId &&
        member.userId === invitation.inviteeUserId &&
        member.status === "active",
    );
    assert.equal(alreadyMember, false, `${invitation.id} invites an existing member`);
  }
});

test("each user has a primary bank account", () => {
  for (const user of data.users) {
    const accounts = data.bank_accounts.filter(
      (account) => account.userId === user.id && !account.deletedAt,
    );
    assert.ok(accounts.length >= 1, `${user.id} has no bank account`);
    assert.equal(
      accounts.filter((account) => account.isPrimary).length,
      1,
      `${user.id} must have exactly one primary account`,
    );
  }
});
