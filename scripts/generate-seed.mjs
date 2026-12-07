/**
 * Generates consistent demo seed JSON using the real split engine.
 * Run: node scripts/generate-seed.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  splitByItems,
  splitCustom,
  splitEqual,
  toExpenseAllocations,
} from "../js/services/split-engine.js";
import { computeTotals } from "../js/utils/money.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, "data");
fs.mkdirSync(dataDir, { recursive: true });

let seq = 0;
const nid = (prefix) => `${prefix}_${String(++seq).padStart(4, "0")}`;
const T = (date, time = "12:00:00") => `${date}T${time}.000Z`;

const users = [
  {
    id: "usr_naya",
    name: "Naya Putri",
    email: "naya@demo.patunganyuk.id",
    phone: "+6281200000001",
    password: "demo123",
    avatarMediaId: null,
    avatarColor: "#7840B8",
    birthDate: "1998-08-12",
    settings: {
      language: "id",
      notifications: { invitations: true, expenses: true, payments: true, reminders: true },
      currency: "IDR",
    },
    createdAt: T("2026-10-01", "08:00:00"),
    updatedAt: T("2026-11-20", "08:00:00"),
  },
  {
    id: "usr_raka",
    name: "Raka Pratama",
    email: "raka@demo.patunganyuk.id",
    phone: "+6281200000002",
    password: "demo123",
    avatarMediaId: null,
    avatarColor: "#10A068",
    birthDate: "1996-03-04",
    settings: {
      language: "id",
      notifications: { invitations: true, expenses: true, payments: true, reminders: true },
      currency: "IDR",
    },
    createdAt: T("2026-10-01", "08:05:00"),
    updatedAt: T("2026-11-20", "08:05:00"),
  },
  {
    id: "usr_sasa",
    name: "Sasa Amelia",
    email: "sasa@demo.patunganyuk.id",
    phone: "+6281200000003",
    password: "demo123",
    avatarMediaId: null,
    avatarColor: "#B26A00",
    birthDate: "1999-11-21",
    settings: {
      language: "id",
      notifications: { invitations: true, expenses: true, payments: true, reminders: true },
      currency: "IDR",
    },
    createdAt: T("2026-10-01", "08:10:00"),
    updatedAt: T("2026-11-20", "08:10:00"),
  },
  {
    id: "usr_bima",
    name: "Bima Saputra",
    email: "bima@demo.patunganyuk.id",
    phone: "+6281200000004",
    password: "demo123",
    avatarMediaId: null,
    avatarColor: "#008050",
    birthDate: "1995-07-17",
    settings: {
      language: "id",
      notifications: { invitations: true, expenses: true, payments: true, reminders: true },
      currency: "IDR",
    },
    createdAt: T("2026-10-02", "09:00:00"),
    updatedAt: T("2026-11-20", "09:00:00"),
  },
  {
    id: "usr_dewi",
    name: "Dewi Lestari",
    email: "dewi@demo.patunganyuk.id",
    phone: "+6281200000005",
    password: "demo123",
    avatarMediaId: null,
    avatarColor: "#C62828",
    birthDate: "1997-01-09",
    settings: {
      language: "id",
      notifications: { invitations: true, expenses: true, payments: true, reminders: true },
      currency: "IDR",
    },
    createdAt: T("2026-10-02", "09:05:00"),
    updatedAt: T("2026-11-20", "09:05:00"),
  },
];

const groups = [
  {
    id: "grp_kantor",
    name: "Makan Siang Kantor",
    description: "Patungan makan siang dan belanja tim.",
    color: "#10A068",
    icon: "utensils",
    currency: "IDR",
    ownerId: "usr_naya",
    status: "active",
    createdAt: T("2026-11-10", "09:00:00"),
    updatedAt: T("2026-12-01", "10:00:00"),
    completedAt: null,
  },
  {
    id: "grp_bandung",
    name: "Trip Bandung",
    description: "Liburan akhir tahun bareng.",
    color: "#7840B8",
    icon: "mountain",
    currency: "IDR",
    ownerId: "usr_naya",
    status: "active",
    createdAt: T("2026-11-20", "10:00:00"),
    updatedAt: T("2026-11-28", "18:00:00"),
    completedAt: null,
  },
  {
    id: "grp_villa",
    name: "Sewa Villa Puncak",
    description: "Villa sudah lunas dan grup ditutup.",
    color: "#B26A00",
    icon: "home",
    currency: "IDR",
    ownerId: "usr_raka",
    status: "completed",
    createdAt: T("2026-10-01", "09:00:00"),
    updatedAt: T("2026-11-15", "17:00:00"),
    completedAt: T("2026-11-15", "17:00:00"),
  },
];

const members = [
  { id: "mem_naya_kantor", groupId: "grp_kantor", userId: "usr_naya", role: "owner", status: "active", joinedAt: T("2026-11-10", "09:00:00"), invitedBy: null },
  { id: "mem_raka_kantor", groupId: "grp_kantor", userId: "usr_raka", role: "admin", status: "active", joinedAt: T("2026-11-10", "09:05:00"), invitedBy: "usr_naya" },
  { id: "mem_sasa_kantor", groupId: "grp_kantor", userId: "usr_sasa", role: "member", status: "active", joinedAt: T("2026-11-10", "09:10:00"), invitedBy: "usr_naya" },

  { id: "mem_naya_bandung", groupId: "grp_bandung", userId: "usr_naya", role: "owner", status: "active", joinedAt: T("2026-11-20", "10:00:00"), invitedBy: null },
  { id: "mem_bima_bandung", groupId: "grp_bandung", userId: "usr_bima", role: "admin", status: "active", joinedAt: T("2026-11-20", "10:05:00"), invitedBy: "usr_naya" },
  { id: "mem_sasa_bandung", groupId: "grp_bandung", userId: "usr_sasa", role: "member", status: "active", joinedAt: T("2026-11-20", "10:10:00"), invitedBy: "usr_naya" },
  { id: "mem_dewi_bandung", groupId: "grp_bandung", userId: "usr_dewi", role: "member", status: "active", joinedAt: T("2026-11-20", "10:15:00"), invitedBy: "usr_naya" },

  { id: "mem_raka_villa", groupId: "grp_villa", userId: "usr_raka", role: "owner", status: "active", joinedAt: T("2026-10-01", "09:00:00"), invitedBy: null },
  { id: "mem_naya_villa", groupId: "grp_villa", userId: "usr_naya", role: "member", status: "active", joinedAt: T("2026-10-01", "09:05:00"), invitedBy: "usr_raka" },
  { id: "mem_sasa_villa", groupId: "grp_villa", userId: "usr_sasa", role: "member", status: "active", joinedAt: T("2026-10-01", "09:10:00"), invitedBy: "usr_raka" },
  { id: "mem_bima_villa", groupId: "grp_villa", userId: "usr_bima", role: "member", status: "active", joinedAt: T("2026-10-01", "09:15:00"), invitedBy: "usr_raka" },
];

const invitations = [
  {
    id: "inv_bima_kantor",
    groupId: "grp_kantor",
    inviterId: "usr_naya",
    inviteeUserId: "usr_bima",
    inviteeEmail: "bima@demo.patunganyuk.id",
    status: "pending",
    createdAt: T("2026-11-30", "11:00:00"),
    respondedAt: null,
    note: "Gabung makan siang tim, yuk!",
  },
  {
    id: "inv_raka_bandung",
    groupId: "grp_bandung",
    inviterId: "usr_naya",
    inviteeUserId: "usr_raka",
    inviteeEmail: "raka@demo.patunganyuk.id",
    status: "pending",
    createdAt: T("2026-11-30", "11:05:00"),
    respondedAt: null,
    note: "Trip Bandung masih ada slot.",
  },
];

const bankAccounts = [
  { id: "bnk_naya_1", userId: "usr_naya", bankCode: "NUS", bankName: "Bank Nusantara", accountNumber: "1234567890", accountHolder: "Naya Putri", isPrimary: true, createdAt: T("2026-10-01", "08:30:00"), updatedAt: T("2026-10-01", "08:30:00"), deletedAt: null },
  { id: "bnk_naya_2", userId: "usr_naya", bankCode: "SMD", bankName: "Bank Samudra", accountNumber: "9876543210", accountHolder: "Naya Putri", isPrimary: false, createdAt: T("2026-10-01", "08:35:00"), updatedAt: T("2026-10-01", "08:35:00"), deletedAt: null },
  { id: "bnk_raka_1", userId: "usr_raka", bankCode: "CKR", bankName: "Bank Cakrawala", accountNumber: "2345678901", accountHolder: "Raka Pratama", isPrimary: true, createdAt: T("2026-10-01", "08:40:00"), updatedAt: T("2026-10-01", "08:40:00"), deletedAt: null },
  { id: "bnk_sasa_1", userId: "usr_sasa", bankCode: "SMD", bankName: "Bank Samudra", accountNumber: "3456789012", accountHolder: "Sasa Amelia", isPrimary: true, createdAt: T("2026-10-01", "08:45:00"), updatedAt: T("2026-10-01", "08:45:00"), deletedAt: null },
  { id: "bnk_bima_1", userId: "usr_bima", bankCode: "NUS", bankName: "Bank Nusantara", accountNumber: "4567890123", accountHolder: "Bima Saputra", isPrimary: true, createdAt: T("2026-10-02", "09:30:00"), updatedAt: T("2026-10-02", "09:30:00"), deletedAt: null },
  { id: "bnk_dewi_1", userId: "usr_dewi", bankCode: "CKR", bankName: "Bank Cakrawala", accountNumber: "5678901234", accountHolder: "Dewi Lestari", isPrimary: true, createdAt: T("2026-10-02", "09:35:00"), updatedAt: T("2026-10-02", "09:35:00"), deletedAt: null },
];

const memberByUser = (groupId, userId) => members.find((member) => member.groupId === groupId && member.userId === userId);
const userById = (id) => users.find((user) => user.id === id);
const primaryBank = (userId) => bankAccounts.find((account) => account.userId === userId && account.isPrimary);

const expenses = [];
const expenseItems = [];
const itemAllocations = [];
const expenseAllocations = [];
const payments = [];
const notifications = [];
const activities = [];

function item(id, groupId, expenseId, name, qty, unitPrice, position, category = "food") {
  return {
    id,
    expenseId,
    groupId,
    name,
    qty,
    unitPrice,
    lineTotal: qty * unitPrice,
    category,
    note: "",
    position,
  };
}

function finalizeExpense({ id, groupId, title, category, date, payerUserId, createdBy, source, receiptMediaId = null, items, adjustments = {}, split, note = "" }) {
  const totals = computeTotals(items, adjustments);
  const selectedMembers = split.memberUserIds.map((userId) => {
    const member = memberByUser(groupId, userId);
    if (!member) throw new Error(`Member ${userId} tidak ada di ${groupId}`);
    return { memberId: member.id, userId: member.userId };
  });

  let result;
  if (split.method === "item") {
    result = splitByItems({
      items,
      adjustments,
      allocations: split.allocations,
      members: selectedMembers,
      payerUserId,
    });
  } else if (split.method === "equal") {
    result = splitEqual({ total: totals.total, members: selectedMembers, payerUserId });
  } else if (split.method === "custom") {
    result = splitCustom({
      total: totals.total,
      members: selectedMembers,
      amountsByMember: split.amountsByMember,
      payerUserId,
    });
  } else {
    throw new Error(`Metode split tidak dikenal: ${split.method}`);
  }

  const now = T(date, "20:00:00");
  const allocations = toExpenseAllocations({
    splitResult: result,
    expenseId: id,
    groupId,
    payerUserId,
    now,
    createId: nid,
  });

  const expense = {
    id,
    groupId,
    title,
    category,
    date,
    payerUserId,
    createdBy,
    source,
    receiptMediaId,
    adjustments: {
      taxRate: adjustments.taxRate ?? 0,
      taxAmount: totals.tax,
      serviceRate: adjustments.serviceRate ?? 0,
      serviceAmount: totals.service,
      deliveryAmount: totals.delivery,
      tipAmount: totals.tip,
      discountAmount: totals.discount,
      otherAmount: totals.other,
      otherLabel: adjustments.otherLabel ?? "",
    },
    totals,
    splitMethod: split.method,
    splitStatus: "final",
    splitConfig: {
      memberIds: selectedMembers.map((member) => member.memberId),
      manualAmounts: split.amountsByMember ?? null,
    },
    note,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  };

  expenses.push(expense);
  expenseItems.push(...items);

  for (const itemRow of result.itemResult?.items ?? []) {
    for (const allocation of itemRow.allocations) {
      itemAllocations.push({
        id: nid("alc"),
        expenseId: id,
        itemId: itemRow.itemId,
        groupId,
        memberId: allocation.memberId,
        mode: allocation.mode,
        units: allocation.units,
        weight: allocation.weight ?? 1,
        shareGroupId: allocation.shareGroupId ?? null,
        amount: allocation.amount,
        createdAt: now,
      });
    }
  }

  expenseAllocations.push(...allocations);
  return { expense, allocations, result };
}

function allocationFor(expenseId, userId) {
  const member = members.find((m) => m.groupId === expenses.find((e) => e.id === expenseId).groupId && m.userId === userId);
  return expenseAllocations.find((bill) => bill.expenseId === expenseId && bill.memberId === member.id);
}

function addPayment({ id, expenseId, bill, fromUserId, toUserId, status, date, reviewedAt = null, reason = null }) {
  const bank = primaryBank(toUserId);
  const payment = {
    id,
    groupId: bill.groupId,
    expenseId,
    allocationIds: [bill.id],
    fromUserId,
    toUserId,
    amount: bill.payableAmount,
    destination: {
      bankAccountId: bank.id,
      bankName: bank.bankName,
      accountNumber: bank.accountNumber,
      accountHolder: bank.accountHolder,
    },
    proofMediaId: `med_${id}`,
    status,
    submittedAt: T(date, "19:00:00"),
    reviewedAt: reviewedAt ? T(reviewedAt, "20:00:00") : null,
    reviewedBy: reviewedAt ? toUserId : null,
    rejectionReason: reason,
    resubmissionCount: status === "rejected" ? 1 : 0,
    transferRef: `TRX-${id.toUpperCase()}`,
    createdAt: T(date, "19:00:00"),
    updatedAt: reviewedAt ? T(reviewedAt, "20:00:00") : T(date, "19:00:00"),
  };
  payments.push(payment);
  bill.currentPaymentId = payment.id;
  bill.status = status;
  bill.paidAmount = status === "verified" ? bill.payableAmount : 0;
  bill.updatedAt = payment.updatedAt;
  return payment;
}

// â”€â”€ e1: item-based, brief example (115.000) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const e1Items = [
  item("itm_e1_nasi", "grp_kantor", "exp_makan_malam", "Nasi Goreng", 1, 35000, 0),
  item("itm_e1_ayam", "grp_kantor", "exp_makan_malam", "Ayam Bakar", 1, 45000, 1),
  item("itm_e1_teh", "grp_kantor", "exp_makan_malam", "Es Teh", 1, 10000, 2),
  item("itm_e1_kentang", "grp_kantor", "exp_makan_malam", "Kentang Goreng", 1, 25000, 3),
];
const e1 = finalizeExpense({
  id: "exp_makan_malam",
  groupId: "grp_kantor",
  title: "Makan Malam Tim",
  category: "food",
  date: "2026-11-28",
  payerUserId: "usr_naya",
  createdBy: "usr_naya",
  source: "manual",
  items: e1Items,
  split: {
    method: "item",
    memberUserIds: ["usr_naya", "usr_raka", "usr_sasa"],
    allocations: [
      { itemId: "itm_e1_nasi", memberId: "mem_naya_kantor", mode: "quantity", units: 1 },
      { itemId: "itm_e1_teh", memberId: "mem_naya_kantor", mode: "quantity", units: 1 },
      { itemId: "itm_e1_ayam", memberId: "mem_raka_kantor", mode: "quantity", units: 1 },
      { itemId: "itm_e1_kentang", memberId: "mem_sasa_kantor", mode: "quantity", units: 1 },
    ],
  },
});

addPayment({
  id: "pay_e1_raka",
  expenseId: "exp_makan_malam",
  bill: allocationFor("exp_makan_malam", "usr_raka"),
  fromUserId: "usr_raka",
  toUserId: "usr_naya",
  status: "pending",
  date: "2026-12-02",
});

addPayment({
  id: "pay_e1_sasa",
  expenseId: "exp_makan_malam",
  bill: allocationFor("exp_makan_malam", "usr_sasa"),
  fromUserId: "usr_sasa",
  toUserId: "usr_naya",
  status: "verified",
  date: "2026-12-01",
  reviewedAt: "2026-12-01",
});

// â”€â”€ e2: equal split, rejected payment â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const e2Items = [
  item("itm_e2_beras", "grp_kantor", "exp_belanja", "Beras 5 kg", 1, 120000, 0, "shopping"),
  item("itm_e2_minyak", "grp_kantor", "exp_belanja", "Minyak Goreng", 2, 30000, 1, "shopping"),
  item("itm_e2_sabun", "grp_kantor", "exp_belanja", "Sabun", 4, 15000, 2, "shopping"),
  item("itm_e2_snack", "grp_kantor", "exp_belanja", "Snack", 3, 20000, 3, "food"),
];
const e2 = finalizeExpense({
  id: "exp_belanja",
  groupId: "grp_kantor",
  title: "Belanja Bulanan",
  category: "shopping",
  date: "2026-11-30",
  payerUserId: "usr_raka",
  createdBy: "usr_raka",
  source: "manual",
  items: e2Items,
  split: {
    method: "equal",
    memberUserIds: ["usr_naya", "usr_raka", "usr_sasa"],
  },
});

addPayment({
  id: "pay_e2_naya",
  expenseId: "exp_belanja",
  bill: allocationFor("exp_belanja", "usr_naya"),
  fromUserId: "usr_naya",
  toUserId: "usr_raka",
  status: "rejected",
  date: "2026-12-03",
  reviewedAt: "2026-12-04",
  reason: "Nominal transfer tidak sesuai tagihan.",
});

// â”€â”€ e3: item-based with quantity + shared + service/delivery/discount â”€â”€â”€â”€â”€
const e3Items = [
  item("itm_e3_timbel", "grp_bandung", "exp_bandung", "Nasi Timbel", 2, 40000, 0),
  item("itm_e3_ayam", "grp_bandung", "exp_bandung", "Ayam Penyet", 2, 35000, 1),
  item("itm_e3_teh", "grp_bandung", "exp_bandung", "Es Teh", 4, 8000, 2),
  item("itm_e3_kentang", "grp_bandung", "exp_bandung", "Kentang Goreng", 1, 25000, 3),
];
const e3 = finalizeExpense({
  id: "exp_bandung",
  groupId: "grp_bandung",
  title: "Makan di Bandung",
  category: "food",
  date: "2026-11-22",
  payerUserId: "usr_bima",
  createdBy: "usr_naya",
  source: "ocr",
  receiptMediaId: "med_seed_receipt_bandung",
  items: e3Items,
  adjustments: { serviceRate: 5, deliveryAmount: 15000, discountAmount: 10000 },
  split: {
    method: "item",
    memberUserIds: ["usr_naya", "usr_bima", "usr_sasa", "usr_dewi"],
    allocations: [
      { itemId: "itm_e3_timbel", memberId: "mem_naya_bandung", mode: "quantity", units: 1 },
      { itemId: "itm_e3_teh", memberId: "mem_naya_bandung", mode: "quantity", units: 2 },
      { itemId: "itm_e3_timbel", memberId: "mem_bima_bandung", mode: "quantity", units: 1 },
      { itemId: "itm_e3_ayam", memberId: "mem_bima_bandung", mode: "quantity", units: 1 },
      { itemId: "itm_e3_teh", memberId: "mem_bima_bandung", mode: "quantity", units: 1 },
      { itemId: "itm_e3_ayam", memberId: "mem_sasa_bandung", mode: "quantity", units: 1 },
      { itemId: "itm_e3_teh", memberId: "mem_sasa_bandung", mode: "quantity", units: 1 },
      { itemId: "itm_e3_kentang", memberId: "mem_sasa_bandung", mode: "shared", units: 1, weight: 1, shareGroupId: "shared_kentang" },
      { itemId: "itm_e3_kentang", memberId: "mem_dewi_bandung", mode: "shared", units: 1, weight: 1, shareGroupId: "shared_kentang" },
    ],
  },
});

addPayment({
  id: "pay_e3_sasa",
  expenseId: "exp_bandung",
  bill: allocationFor("exp_bandung", "usr_sasa"),
  fromUserId: "usr_sasa",
  toUserId: "usr_bima",
  status: "pending",
  date: "2026-12-04",
});

addPayment({
  id: "pay_e3_dewi",
  expenseId: "exp_bandung",
  bill: allocationFor("exp_bandung", "usr_dewi"),
  fromUserId: "usr_dewi",
  toUserId: "usr_bima",
  status: "verified",
  date: "2026-11-29",
  reviewedAt: "2026-11-29",
});

// â”€â”€ e4: manual nominal split, all verified â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const e4Items = [
  item("itm_e4_kopi", "grp_bandung", "exp_kopi", "Kopi Susu", 3, 25000, 0, "food"),
  item("itm_e4_croissant", "grp_bandung", "exp_kopi", "Croissant", 1, 15000, 1, "food"),
];
const e4 = finalizeExpense({
  id: "exp_kopi",
  groupId: "grp_bandung",
  title: "Kopi Sore",
  category: "food",
  date: "2026-11-25",
  payerUserId: "usr_naya",
  createdBy: "usr_naya",
  source: "manual",
  items: e4Items,
  split: {
    method: "custom",
    memberUserIds: ["usr_naya", "usr_bima", "usr_dewi"],
    amountsByMember: {
      mem_naya_bandung: 30000,
      mem_bima_bandung: 30000,
      mem_dewi_bandung: 30000,
    },
  },
  note: "Dibagi manual supaya sederhana.",
});

addPayment({
  id: "pay_e4_bima",
  expenseId: "exp_kopi",
  bill: allocationFor("exp_kopi", "usr_bima"),
  fromUserId: "usr_bima",
  toUserId: "usr_naya",
  status: "verified",
  date: "2026-11-26",
  reviewedAt: "2026-11-26",
});

addPayment({
  id: "pay_e4_dewi",
  expenseId: "exp_kopi",
  bill: allocationFor("exp_kopi", "usr_dewi"),
  fromUserId: "usr_dewi",
  toUserId: "usr_naya",
  status: "verified",
  date: "2026-11-27",
  reviewedAt: "2026-11-27",
});

// â”€â”€ e5: completed group, all verified â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const e5Items = [
  item("itm_e5_villa", "grp_villa", "exp_villa", "Sewa Villa 2 malam", 2, 500000, 0, "stay"),
  item("itm_e5_bbq", "grp_villa", "exp_villa", "Paket BBQ", 1, 200000, 1, "food"),
];
const e5 = finalizeExpense({
  id: "exp_villa",
  groupId: "grp_villa",
  title: "Sewa Villa Puncak",
  category: "stay",
  date: "2026-11-14",
  payerUserId: "usr_raka",
  createdBy: "usr_raka",
  source: "manual",
  items: e5Items,
  split: {
    method: "equal",
    memberUserIds: ["usr_raka", "usr_naya", "usr_sasa", "usr_bima"],
  },
});

for (const [paymentId, userId, date] of [
  ["pay_e5_naya", "usr_naya", "2026-11-14"],
  ["pay_e5_sasa", "usr_sasa", "2026-11-15"],
  ["pay_e5_bima", "usr_bima", "2026-11-15"],
]) {
  addPayment({
    id: paymentId,
    expenseId: "exp_villa",
    bill: allocationFor("exp_villa", userId),
    fromUserId: userId,
    toUserId: "usr_raka",
    status: "verified",
    date,
    reviewedAt: date,
  });
}

// â”€â”€ e6: draft expense (no allocations yet) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const e6Items = [
  item("itm_e6_nasi", "grp_kantor", "exp_draft", "Nasi Padang", 2, 25000, 0),
  item("itm_e6_teh", "grp_kantor", "exp_draft", "Es Teh", 2, 10000, 1),
];
const e6Totals = computeTotals(e6Items, {});
expenses.push({
  id: "exp_draft",
  groupId: "grp_kantor",
  title: "Makan Siang (draft)",
  category: "food",
  date: "2026-12-01",
  payerUserId: "usr_naya",
  createdBy: "usr_naya",
  source: "manual",
  receiptMediaId: null,
  adjustments: {
    taxRate: 0,
    taxAmount: 0,
    serviceRate: 0,
    serviceAmount: 0,
    deliveryAmount: 0,
    tipAmount: 0,
    discountAmount: 0,
    otherAmount: 0,
    otherLabel: "",
  },
  totals: e6Totals,
  splitMethod: "item",
  splitStatus: "draft",
  splitConfig: { memberIds: ["mem_naya_kantor", "mem_raka_kantor", "mem_sasa_kantor"], manualAmounts: null },
  note: "Belum dibagi.",
  deletedAt: null,
  createdAt: T("2026-12-01", "11:30:00"),
  updatedAt: T("2026-12-01", "11:30:00"),
});
expenseItems.push(...e6Items);

// â”€â”€ notifications â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function notif({ id, userId, type, title, body, link, groupId = null, entityId = null, actorUserId = null, isRead = false, createdAt }) {
  notifications.push({
    id,
    userId,
    type,
    titleKey: type,
    bodyKey: `${type}_body`,
    params: {},
    title,
    body,
    link,
    groupId,
    entityId,
    isRead,
    actorUserId,
    createdAt,
  });
}

notif({ id: "ntf_0001", userId: "usr_naya", type: "proof_submitted", title: "Bukti pembayaran baru", body: "Raka mengirim bukti untuk Makan Malam Tim.", link: { page: "payments/detail", id: "pay_e1_raka" }, groupId: "grp_kantor", entityId: "pay_e1_raka", actorUserId: "usr_raka", createdAt: T("2026-12-02", "19:01:00") });
notif({ id: "ntf_0002", userId: "usr_naya", type: "bill_created", title: "Tagihan baru", body: "Kamu punya tagihan dari Trip Bandung.", link: { page: "payments/index", id: null }, groupId: "grp_bandung", entityId: "exp_bandung", actorUserId: "usr_bima", createdAt: T("2026-11-22", "20:01:00") });
notif({ id: "ntf_0003", userId: "usr_raka", type: "invitation_received", title: "Undangan grup", body: "Naya mengundangmu ke Trip Bandung.", link: { page: "groups/invitations", id: "inv_raka_bandung" }, groupId: "grp_bandung", entityId: "inv_raka_bandung", actorUserId: "usr_naya", createdAt: T("2026-11-30", "11:05:00") });
notif({ id: "ntf_0004", userId: "usr_raka", type: "proof_submitted", title: "Bukti pembayaran baru", body: "Naya mengirim bukti untuk Belanja Bulanan.", link: { page: "payments/verify", id: "pay_e2_naya" }, groupId: "grp_kantor", entityId: "pay_e2_naya", actorUserId: "usr_naya", isRead: true, createdAt: T("2026-12-03", "19:01:00") });
notif({ id: "ntf_0005", userId: "usr_naya", type: "payment_rejected", title: "Pembayaran ditolak", body: "Raka menolak bukti Belanja Bulanan: nominal tidak sesuai.", link: { page: "payments/detail", id: "pay_e2_naya" }, groupId: "grp_kantor", entityId: "pay_e2_naya", actorUserId: "usr_raka", createdAt: T("2026-12-04", "20:01:00") });
notif({ id: "ntf_0006", userId: "usr_sasa", type: "payment_approved", title: "Pembayaran disetujui", body: "Naya menyetujui pembayaranmu untuk Makan Malam Tim.", link: { page: "payments/detail", id: "pay_e1_sasa" }, groupId: "grp_kantor", entityId: "pay_e1_sasa", actorUserId: "usr_naya", isRead: true, createdAt: T("2026-12-01", "20:01:00") });
notif({ id: "ntf_0007", userId: "usr_bima", type: "proof_submitted", title: "Bukti pembayaran baru", body: "Sasa mengirim bukti untuk Makan di Bandung.", link: { page: "payments/verify", id: "pay_e3_sasa" }, groupId: "grp_bandung", entityId: "pay_e3_sasa", actorUserId: "usr_sasa", createdAt: T("2026-12-04", "19:01:00") });
notif({ id: "ntf_0008", userId: "usr_dewi", type: "payment_approved", title: "Pembayaran disetujui", body: "Bima menyetujui pembayaranmu untuk Makan di Bandung.", link: { page: "payments/detail", id: "pay_e3_dewi" }, groupId: "grp_bandung", entityId: "pay_e3_dewi", actorUserId: "usr_bima", isRead: true, createdAt: T("2026-11-29", "20:01:00") });
notif({ id: "ntf_0009", userId: "usr_sasa", type: "bill_created", title: "Tagihan baru", body: "Kamu punya tagihan dari Makan di Bandung.", link: { page: "payments/index", id: null }, groupId: "grp_bandung", entityId: "exp_bandung", actorUserId: "usr_bima", createdAt: T("2026-11-22", "20:02:00") });
for (const userId of ["usr_raka", "usr_naya", "usr_sasa", "usr_bima"]) {
  notif({ id: nid("ntf"), userId, type: "group_completed", title: "Grup selesai", body: "Sewa Villa Puncak sudah lunas dan ditutup.", link: { page: "groups/detail", id: "grp_villa" }, groupId: "grp_villa", entityId: "grp_villa", actorUserId: "usr_raka", isRead: true, createdAt: T("2026-11-15", "17:01:00") });
}

// â”€â”€ activities â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function activity({ id, groupId, actorUserId, type, entityType, entityId, summaryKey, params = {}, createdAt }) {
  activities.push({ id, groupId, actorUserId, type, entityType, entityId, summaryKey, params, createdAt });
}

activity({ id: "act_0001", groupId: "grp_kantor", actorUserId: "usr_naya", type: "group_created", entityType: "group", entityId: "grp_kantor", summaryKey: "activity_group_created", params: { name: "Makan Siang Kantor" }, createdAt: T("2026-11-10", "09:00:00") });
activity({ id: "act_0002", groupId: "grp_kantor", actorUserId: "usr_raka", type: "member_joined", entityType: "member", entityId: "mem_raka_kantor", summaryKey: "activity_member_joined", params: { name: "Raka" }, createdAt: T("2026-11-10", "09:05:00") });
activity({ id: "act_0003", groupId: "grp_kantor", actorUserId: "usr_naya", type: "expense_created", entityType: "expense", entityId: "exp_makan_malam", summaryKey: "activity_expense_created", params: { title: "Makan Malam Tim", amount: 115000 }, createdAt: T("2026-11-28", "20:00:00") });
activity({ id: "act_0004", groupId: "grp_kantor", actorUserId: "usr_naya", type: "split_saved", entityType: "expense", entityId: "exp_makan_malam", summaryKey: "activity_split_saved", params: { title: "Makan Malam Tim", amount: 115000 }, createdAt: T("2026-11-28", "20:01:00") });
activity({ id: "act_0005", groupId: "grp_kantor", actorUserId: "usr_raka", type: "payment_submitted", entityType: "payment", entityId: "pay_e1_raka", summaryKey: "activity_payment_submitted", params: { amount: 45000 }, createdAt: T("2026-12-02", "19:00:00") });
activity({ id: "act_0006", groupId: "grp_kantor", actorUserId: "usr_naya", type: "payment_approved", entityType: "payment", entityId: "pay_e1_sasa", summaryKey: "activity_payment_approved", params: { name: "Sasa", amount: 25000 }, createdAt: T("2026-12-01", "20:00:00") });
activity({ id: "act_0007", groupId: "grp_kantor", actorUserId: "usr_raka", type: "expense_created", entityType: "expense", entityId: "exp_belanja", summaryKey: "activity_expense_created", params: { title: "Belanja Bulanan", amount: 300000 }, createdAt: T("2026-11-30", "20:00:00") });
activity({ id: "act_0008", groupId: "grp_kantor", actorUserId: "usr_raka", type: "payment_rejected", entityType: "payment", entityId: "pay_e2_naya", summaryKey: "activity_payment_rejected", params: { name: "Naya", amount: 100000 }, createdAt: T("2026-12-04", "20:00:00") });
activity({ id: "act_0009", groupId: "grp_bandung", actorUserId: "usr_naya", type: "group_created", entityType: "group", entityId: "grp_bandung", summaryKey: "activity_group_created", params: { name: "Trip Bandung" }, createdAt: T("2026-11-20", "10:00:00") });
activity({ id: "act_0010", groupId: "grp_bandung", actorUserId: "usr_naya", type: "expense_created", entityType: "expense", entityId: "exp_bandung", summaryKey: "activity_expense_created", params: { title: "Makan di Bandung", amount: 222350 }, createdAt: T("2026-11-22", "20:00:00") });
activity({ id: "act_0011", groupId: "grp_bandung", actorUserId: "usr_sasa", type: "payment_submitted", entityType: "payment", entityId: "pay_e3_sasa", summaryKey: "activity_payment_submitted", params: { amount: allocationFor("exp_bandung", "usr_sasa").payableAmount }, createdAt: T("2026-12-04", "19:00:00") });
activity({ id: "act_0012", groupId: "grp_bandung", actorUserId: "usr_bima", type: "payment_approved", entityType: "payment", entityId: "pay_e3_dewi", summaryKey: "activity_payment_approved", params: { name: "Dewi", amount: 13427 }, createdAt: T("2026-11-29", "20:00:00") });
activity({ id: "act_0013", groupId: "grp_villa", actorUserId: "usr_raka", type: "group_created", entityType: "group", entityId: "grp_villa", summaryKey: "activity_group_created", params: { name: "Sewa Villa Puncak" }, createdAt: T("2026-10-01", "09:00:00") });
activity({ id: "act_0014", groupId: "grp_villa", actorUserId: "usr_raka", type: "group_completed", entityType: "group", entityId: "grp_villa", summaryKey: "activity_group_completed", params: { name: "Sewa Villa Puncak" }, createdAt: T("2026-11-15", "17:00:00") });
activity({ id: "act_0015", groupId: "grp_kantor", actorUserId: "usr_naya", type: "expense_created", entityType: "expense", entityId: "exp_draft", summaryKey: "activity_expense_created", params: { title: "Makan Siang (draft)", amount: 70000 }, createdAt: T("2026-12-01", "11:30:00") });

// â”€â”€ write files â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const output = {
  "users.json": users,
  "groups.json": groups,
  "members.json": members,
  "invitations.json": invitations,
  "expenses.json": expenses,
  "expense-items.json": expenseItems,
  "item-allocations.json": itemAllocations,
  "expense-allocations.json": expenseAllocations,
  "payments.json": payments,
  "bank-accounts.json": bankAccounts,
  "notifications.json": notifications,
  "activities.json": activities,
  "split-drafts.json": [],
  "password-resets.json": [],
};

for (const [file, rows] of Object.entries(output)) {
  fs.writeFileSync(path.join(dataDir, file), JSON.stringify(rows, null, 2) + "\n", "utf8");
}

console.log("Seed generated:");
for (const [file, rows] of Object.entries(output)) {
  console.log(`  ${file.padEnd(24)} ${rows.length} records`);
}
console.log(`\nTotals check:`);
for (const expense of expenses) {
  if (expense.splitStatus === "draft") {
    console.log(`  ${expense.id.padEnd(20)} total=${expense.totals.total} draft (belum ada tagihan)`);
    continue;
  }
  const bills = expenseAllocations.filter((bill) => bill.expenseId === expense.id);
  const billTotal = bills.reduce((sum, bill) => sum + bill.amount, 0);
  console.log(`  ${expense.id.padEnd(20)} total=${expense.totals.total} bills=${billTotal} ${billTotal === expense.totals.total ? "OK" : "MISMATCH"}`);
}


