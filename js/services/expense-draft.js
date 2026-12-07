import { computeTotals } from "../utils/money.js";
import { createId } from "../utils/id.js";

export function normalizeItems(items) {
  return items
    .map((item) => ({
      name: String(item.name ?? "").trim(),
      qty: Math.max(1, Math.trunc(Number(item.qty) || 1)),
      unitPrice: Math.max(0, Math.trunc(Number(item.unitPrice) || 0)),
      category: item.category ?? "food",
    }))
    .filter((item) => item.name.length > 0);
}

export function calculateDraft({ items, adjustments = {} }) {
  const normalized = normalizeItems(items);
  const totals = computeTotals(normalized, {
    taxAmount: Math.max(0, Math.trunc(Number(adjustments.taxAmount) || 0)),
    serviceAmount: Math.max(0, Math.trunc(Number(adjustments.serviceAmount) || 0)),
    deliveryAmount: Math.max(0, Math.trunc(Number(adjustments.deliveryAmount) || 0)),
    tipAmount: Math.max(0, Math.trunc(Number(adjustments.tipAmount) || 0)),
    discountAmount: Math.max(0, Math.trunc(Number(adjustments.discountAmount) || 0)),
    otherAmount: Math.max(0, Math.trunc(Number(adjustments.otherAmount) || 0)),
    otherLabel: String(adjustments.otherLabel ?? ""),
  });
  return { items: normalized, totals };
}

export function loadDraft(db, expenseId) {
  const expense = db.find("expenses", expenseId);
  if (!expense) return null;
  const items = db.data.expense_items
    .filter((item) => item.expenseId === expenseId)
    .sort((a, b) => a.position - b.position);
  return { expense, items };
}

export function assignDraftGroup(db, { expenseId, groupId, viewerId }) {
  const expense = db.find("expenses", expenseId);
  if (!expense) throw new Error("Pengeluaran tidak ditemukan.");
  if (expense.splitStatus === "final") throw new Error("Pengeluaran sudah dibagi dan tidak dapat dipindah grup.");
  const member = db.data.members.find(
    (row) => row.groupId === groupId && row.userId === viewerId && row.status === "active",
  );
  if (!member) throw new Error("Kamu bukan anggota aktif grup tujuan.");

  const now = new Date().toISOString();
  db.transaction((data) => {
    const row = data.expenses.find((item) => item.id === expenseId);
    if (!row) throw new Error("Pengeluaran tidak ditemukan.");
    row.groupId = groupId;
    row.updatedAt = now;
    for (const item of data.expense_items.filter((item) => item.expenseId === expenseId)) {
      item.groupId = groupId;
    }
    data.split_drafts = data.split_drafts.filter(
      (draft) => !(draft.expenseId === expenseId && draft.userId === viewerId),
    );
    row.splitConfig = { memberIds: [], manualAmounts: null };
  });
  return db.find("expenses", expenseId);
}

export function saveDraft(db, {
  expenseId,
  groupId,
  viewer,
  title,
  date,
  category = "food",
  source = "manual",
  receiptMediaId = null,
  items,
  adjustments = {},
  feeInputs = {},
  note = "",
}) {
  const { items: normalized, totals } = calculateDraft({ items, adjustments });
  if (!title?.trim()) throw new Error("Nama pengeluaran wajib diisi.");
  if (!normalized.length) throw new Error("Tambahkan minimal satu item.");
  if (totals.total <= 0) throw new Error("Total pengeluaran harus lebih dari Rp0.");

  const now = new Date().toISOString();
  const existing = expenseId ? db.find("expenses", expenseId) : null;
  if (existing && existing.splitStatus === "final") {
    throw new Error("Pengeluaran yang sudah dibagi tidak dapat diedit dari sini.");
  }
  const id = existing?.id ?? createId("exp");

  db.transaction((data) => {
    let expense = data.expenses.find((row) => row.id === id);
    if (!expense) {
      expense = {
        id,
        groupId,
        title: "",
        category,
        date,
        payerUserId: viewer.id,
        createdBy: viewer.id,
        source,
        receiptMediaId,
        adjustments: {},
        totals: {},
        splitMethod: "item",
        splitStatus: "draft",
        splitConfig: { memberIds: [], manualAmounts: null },
        note: "",
        deletedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      data.expenses.push(expense);
    }
    Object.assign(expense, {
      title: title.trim(),
      category,
      date,
      source,
      receiptMediaId,
      adjustments: {
        taxRate: 0,
        taxAmount: totals.tax,
        serviceRate: 0,
        serviceAmount: totals.service,
        deliveryAmount: totals.delivery,
        tipAmount: totals.tip,
        discountAmount: totals.discount,
        otherAmount: totals.other,
        otherLabel: String(adjustments.otherLabel ?? ""),
        feeInputs: feeInputs && Object.keys(feeInputs).length ? feeInputs : undefined,
      },
      totals,
      note,
      updatedAt: now,
    });

    data.expense_items = data.expense_items.filter((item) => item.expenseId !== id);
    normalized.forEach((item, index) => {
      data.expense_items.push({
        id: createId("itm"),
        expenseId: id,
        groupId,
        name: item.name,
        qty: item.qty,
        unitPrice: item.unitPrice,
        lineTotal: item.qty * item.unitPrice,
        category: item.category,
        note: "",
        position: index,
      });
    });
  });

  return { expenseId: id, totals };
}
