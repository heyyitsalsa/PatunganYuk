/**
 * PatunganYuk — read-only selectors. All dashboard numbers come from here.
 */

import { sum } from "../utils/money.js";
import { computeProgress } from "./payment-engine.js";

export function activeExpenses(data, groupId) {
  return data.expenses
    .filter((expense) => expense.groupId === groupId && !expense.deletedAt)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function finalizedExpenses(data, groupId) {
  return activeExpenses(data, groupId).filter((expense) => expense.splitStatus === "final");
}

export function groupTotal(data, groupId, { includeDrafts = false } = {}) {
  const expenses = includeDrafts ? activeExpenses(data, groupId) : finalizedExpenses(data, groupId);
  return sum(expenses.map((expense) => expense.totals?.total ?? 0));
}

export function billsForExpense(data, expenseId) {
  return data.expense_allocations.filter((bill) => bill.expenseId === expenseId);
}

export function groupBills(data, groupId) {
  return data.expense_allocations.filter((bill) => bill.groupId === groupId);
}

export function groupProgress(data, groupId) {
  return computeProgress(groupBills(data, groupId));
}

export function memberByUser(data, groupId, userId) {
  return data.members.find(
    (member) => member.groupId === groupId && member.userId === userId && member.status === "active",
  ) ?? null;
}

export function userGroups(data, userId, status) {
  const memberships = data.members.filter(
    (member) => member.userId === userId && member.status === "active",
  );
  const groupIds = new Set(memberships.map((member) => member.groupId));
  return data.groups
    .filter((group) => groupIds.has(group.id) && (!status || group.status === status))
    .map((group) => ({
      ...group,
      progress: groupProgress(data, group.id),
      total: groupTotal(data, group.id),
      memberCount: data.members.filter((member) => member.groupId === group.id && member.status === "active").length,
    }))
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
}

function enrichBill(data, bill) {
  const expense = data.expenses.find((row) => row.id === bill.expenseId) ?? null;
  const group = data.groups.find((row) => row.id === bill.groupId) ?? null;
  const member = data.members.find((row) => row.id === bill.memberId) ?? null;
  const debtor = data.users.find((row) => row.id === member?.userId) ?? null;
  const creditor = data.users.find((row) => row.id === bill.payerUserId) ?? null;
  return { bill, expense, group, member, debtor, creditor };
}

export function userBills(data, userId, { includeSettled = false } = {}) {
  const memberships = new Set(
    data.members.filter((member) => member.userId === userId).map((member) => member.id),
  );
  return data.expense_allocations
    .filter((bill) => memberships.has(bill.memberId) && bill.payableAmount > 0)
    .filter((bill) => includeSettled || bill.status !== "verified")
    .map((bill) => enrichBill(data, bill))
    .filter((row) => row.expense && !row.expense.deletedAt)
    .sort((a, b) => (a.bill.updatedAt < b.bill.updatedAt ? 1 : -1));
}

export function userReceivables(data, userId, { includeSettled = false } = {}) {
  return data.expense_allocations
    .filter((bill) => bill.payerUserId === userId && bill.payableAmount > 0)
    .filter((bill) => includeSettled || bill.status !== "verified")
    .map((bill) => enrichBill(data, bill))
    .filter((row) => row.expense && !row.expense.deletedAt)
    .sort((a, b) => (a.bill.updatedAt < b.bill.updatedAt ? 1 : -1));
}

export function dashboardSummary(data, userId) {
  const bills = userBills(data, userId);
  const receivables = userReceivables(data, userId);
  const settled = userBills(data, userId, { includeSettled: true })
    .filter((row) => row.bill.status === "verified");

  const totalOutstanding = sum(bills.map((row) => row.bill.payableAmount));
  const pending = sum(bills.filter((row) => row.bill.status === "pending").map((row) => row.bill.payableAmount));
  const rejected = sum(bills.filter((row) => row.bill.status === "rejected").map((row) => row.bill.payableAmount));
  const unpaid = sum(bills.filter((row) => row.bill.status === "unpaid").map((row) => row.bill.payableAmount));
  const receivable = sum(receivables.map((row) => row.bill.payableAmount));
  const paid = sum(settled.map((row) => row.bill.payableAmount));

  return {
    totalOutstanding,
    pending,
    rejected,
    unpaid,
    receivable,
    paid,
    groupsActive: userGroups(data, userId, "active").length,
    groupsCompleted: userGroups(data, userId, "completed").length,
    bills: bills.length,
  };
}

export function accessibleGroupIds(data, userId) {
  return new Set(
    data.members
      .filter((member) => member.userId === userId && member.status === "active")
      .map((member) => member.groupId),
  );
}

export function recentActivities(data, userId, limit = 8) {
  const groupIds = accessibleGroupIds(data, userId);
  return data.activities
    .filter((activity) => !activity.groupId || groupIds.has(activity.groupId))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, limit)
    .map((activity) => ({
      ...activity,
      actor: data.users.find((user) => user.id === activity.actorUserId) ?? null,
      group: activity.groupId ? data.groups.find((group) => group.id === activity.groupId) ?? null : null,
    }));
}

export function unreadNotifications(data, userId) {
  return data.notifications.filter((notification) => notification.userId === userId && !notification.isRead);
}

export function userBankAccounts(data, userId, { includeDeleted = false } = {}) {
  return data.bank_accounts
    .filter((account) => account.userId === userId && (includeDeleted || !account.deletedAt))
    .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.bankName.localeCompare(b.bankName));
}

export function primaryBankAccount(data, userId) {
  return userBankAccounts(data, userId).find((account) => account.isPrimary)
    ?? userBankAccounts(data, userId)[0]
    ?? null;
}

export function groupCompletionChecklist(data, groupId) {
  const expenses = activeExpenses(data, groupId);
  const drafts = expenses.filter((expense) => expense.splitStatus !== "final");
  const bills = groupBills(data, groupId);
  const unpaid = bills.filter((bill) => bill.payableAmount > 0 && bill.status === "unpaid");
  const pending = bills.filter((bill) => bill.status === "pending");
  const rejected = bills.filter((bill) => bill.status === "rejected");
  const allSettled = bills
    .filter((bill) => bill.payableAmount > 0)
    .every((bill) => bill.status === "verified");

  return {
    ok: drafts.length === 0 && unpaid.length === 0 && pending.length === 0 && rejected.length === 0 && allSettled,
    drafts,
    unpaid,
    pending,
    rejected,
    allSettled,
  };
}

export function groupDetail(data, groupId, viewerUserId) {
  const group = data.groups.find((row) => row.id === groupId) ?? null;
  if (!group) return null;
  const members = data.members
    .filter((member) => member.groupId === groupId && member.status === "active")
    .map((member) => ({
      ...member,
      user: data.users.find((user) => user.id === member.userId) ?? null,
    }));
  return {
    group,
    members,
    expenses: activeExpenses(data, groupId),
    bills: groupBills(data, groupId),
    progress: groupProgress(data, groupId),
    total: groupTotal(data, groupId),
    viewerRole: members.find((member) => member.userId === viewerUserId)?.role ?? null,
    checklist: groupCompletionChecklist(data, groupId),
  };
}
