/**
 * PatunganYuk — split bill engine (pure, no DOM, no storage).
 *
 * Supports:
 *  - equal split
 *  - manual nominal split
 *  - item-based split with quantity and shared blocks
 *  - proportional tax/service/delivery/tip/other/discount
 *  - payer handling (payable = 0 for the payer)
 *
 * Invariant: sum(member.amount) === totals.total for every successful split.
 */

import {
  allocateProportional,
  assertInteger,
  computeTotals,
  sum,
} from "../utils/money.js";

export class SplitValidationError extends RangeError {
  constructor(message, details = {}) {
    super(message);
    this.name = "SplitValidationError";
    this.details = details;
  }
}

function assertUniqueMemberIds(memberIds) {
  if (!Array.isArray(memberIds) || memberIds.length === 0) {
    throw new SplitValidationError("Pilih minimal satu anggota");
  }
  const unique = new Set(memberIds);
  if (unique.size !== memberIds.length) {
    throw new SplitValidationError("Anggota tidak boleh duplikat");
  }
  return memberIds;
}

function emptyMemberSubtotals(memberIds) {
  return Object.fromEntries(memberIds.map((memberId) => [memberId, 0]));
}

/**
 * Turns raw item allocation choices into validated amounts.
 *
 * allocation shape:
 *   { itemId, memberId, mode: "quantity"|"shared", units, weight?, shareGroupId? }
 */
export function buildItemAllocations({ items, allocations = [], memberIds }) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new SplitValidationError("Tambahkan minimal satu item");
  }
  assertUniqueMemberIds(memberIds);

  const memberSet = new Set(memberIds);
  const itemsById = new Map(items.map((item) => [item.id, item]));
  const memberSubtotals = emptyMemberSubtotals(memberIds);
  const quantityKeys = new Set();
  const sharedBlocks = new Map();
  const perItemAllocations = new Map(items.map((item) => [item.id, []]));

  for (const raw of allocations) {
    const item = itemsById.get(raw.itemId);
    if (!item) throw new SplitValidationError(`Item ${raw.itemId} tidak ditemukan`);
    if (!memberSet.has(raw.memberId)) {
      throw new SplitValidationError("Alokasi untuk anggota yang tidak dipilih");
    }

    assertInteger(item.qty, "item.qty", { min: 1 });
    assertInteger(item.unitPrice, "item.unitPrice", { min: 0 });

    const mode = raw.mode;
    if (mode !== "quantity" && mode !== "shared") {
      throw new SplitValidationError("Mode alokasi tidak dikenal");
    }

    const units = raw.units === undefined ? 1 : raw.units;
    assertInteger(units, "units", { min: 1 });

    if (mode === "quantity") {
      const key = `${raw.itemId}::${raw.memberId}`;
      if (quantityKeys.has(key)) {
        throw new SplitValidationError("Satu anggota hanya boleh punya satu alokasi quantity per item");
      }
      quantityKeys.add(key);
      perItemAllocations.get(raw.itemId).push({
        memberId: raw.memberId,
        mode,
        units,
        weight: 1,
        shareGroupId: null,
      });
      continue;
    }

    if (!raw.shareGroupId || typeof raw.shareGroupId !== "string") {
      throw new SplitValidationError("Item bersama membutuhkan shareGroupId");
    }
    const weight = raw.weight === undefined ? 1 : raw.weight;
    assertInteger(weight, "weight", { min: 1 });

    const blockKey = `${raw.itemId}::${raw.shareGroupId}`;
    if (!sharedBlocks.has(blockKey)) {
      sharedBlocks.set(blockKey, {
        itemId: raw.itemId,
        shareGroupId: raw.shareGroupId,
        units,
        members: new Set(),
        entries: [],
      });
    }
    const block = sharedBlocks.get(blockKey);
    if (block.units !== units) {
      throw new SplitValidationError("Semua anggota dalam satu blok bersama harus berbagi jumlah unit yang sama");
    }
    if (block.members.has(raw.memberId)) {
      throw new SplitValidationError("Anggota yang sama tidak boleh muncul dua kali dalam satu blok bersama");
    }
    block.members.add(raw.memberId);
    block.entries.push({ memberId: raw.memberId, weight });
    perItemAllocations.get(raw.itemId).push({
      memberId: raw.memberId,
      mode,
      units,
      weight,
      shareGroupId: raw.shareGroupId,
    });
  }

  for (const block of sharedBlocks.values()) {
    if (block.members.size < 2) {
      throw new SplitValidationError("Item bersama harus dibagi minimal dua anggota");
    }
  }

  const itemResults = [];
  const unallocated = [];
  let allocatedGrandTotal = 0;

  for (const item of items) {
    assertInteger(item.qty, "item.qty", { min: 1 });
    assertInteger(item.unitPrice, "item.unitPrice", { min: 0 });
    const lineTotal = item.qty * item.unitPrice;
    const rawAllocations = perItemAllocations.get(item.id);

    let allocatedUnits = 0;
    for (const entry of rawAllocations) {
      if (entry.mode === "quantity") allocatedUnits += entry.units;
    }
    for (const block of sharedBlocks.values()) {
      if (block.itemId === item.id) allocatedUnits += block.units;
    }

    if (allocatedUnits > item.qty) {
      throw new SplitValidationError(
        `Kuantitas ${item.name ?? item.id} melebihi stok (${item.qty})`,
        { itemId: item.id, allocatedUnits, available: item.qty },
      );
    }

    const results = [];
    for (const entry of rawAllocations) {
      if (entry.mode !== "quantity") continue;
      const amount = entry.units * item.unitPrice;
      results.push({ ...entry, amount });
      memberSubtotals[entry.memberId] += amount;
      allocatedGrandTotal += amount;
    }

    for (const block of sharedBlocks.values()) {
      if (block.itemId !== item.id) continue;
      const blockTotal = block.units * item.unitPrice;
      const amounts = allocateProportional(
        blockTotal,
        block.entries.map((entry) => entry.weight),
      );
      block.entries.forEach((entry, index) => {
        const amount = amounts[index];
        results.push({
          memberId: entry.memberId,
          mode: "shared",
          units: block.units,
          weight: entry.weight,
          shareGroupId: block.shareGroupId,
          amount,
        });
        memberSubtotals[entry.memberId] += amount;
        allocatedGrandTotal += amount;
      });
    }

    const unallocatedUnits = item.qty - allocatedUnits;
    if (unallocatedUnits > 0) {
      unallocated.push({
        itemId: item.id,
        name: item.name,
        units: unallocatedUnits,
        amount: unallocatedUnits * item.unitPrice,
      });
    }

    itemResults.push({
      itemId: item.id,
      name: item.name,
      qty: item.qty,
      unitPrice: item.unitPrice,
      lineTotal,
      allocatedUnits,
      unallocatedUnits,
      allocations: results,
    });
  }

  return {
    items: itemResults,
    memberSubtotals,
    allocatedTotal: allocatedGrandTotal,
    unallocated,
    allAllocated: unallocated.length === 0,
  };
}

function withPayable(members, payerUserId) {
  return members.map((member) => ({
    ...member,
    isPayer: member.userId === payerUserId,
    payableAmount: member.userId === payerUserId ? 0 : member.amount,
  }));
}

/**
 * Equal split. `members` is [{ memberId, userId }].
 */
export function splitEqual({ total, members, payerUserId }) {
  assertInteger(total, "total", { min: 0 });
  if (!Array.isArray(members) || members.length === 0) {
    throw new SplitValidationError("Pilih minimal satu anggota");
  }
  const ids = assertUniqueMemberIds(members.map((member) => member.memberId));
  const amounts = allocateProportional(total, ids.map(() => 1));

  const result = members.map((member, index) => ({
    memberId: member.memberId,
    userId: member.userId,
    itemsSubtotal: 0,
    adjustmentsShare: 0,
    discountShare: 0,
    amount: amounts[index],
  }));

  const priced = withPayable(result, payerUserId);
  const finalSum = sum(priced.map((member) => member.amount));
  if (finalSum !== total) {
    throw new SplitValidationError("Pembagian tidak sama dengan total", { finalSum, total });
  }
  return { method: "equal", total, members: priced, totals: null, itemResult: null };
}

/**
 * Manual nominal split. `amountsByMember` is { [memberId]: integer }.
 */
export function splitCustom({ total, members, amountsByMember, payerUserId }) {
  assertInteger(total, "total", { min: 0 });
  if (!Array.isArray(members) || members.length === 0) {
    throw new SplitValidationError("Pilih minimal satu anggota");
  }
  const memberIds = assertUniqueMemberIds(members.map((member) => member.memberId));
  const allowed = new Set(memberIds);

  for (const [memberId, amount] of Object.entries(amountsByMember ?? {})) {
    if (!allowed.has(memberId) && amount > 0) {
      throw new SplitValidationError("Nominal diberikan kepada anggota yang tidak dipilih");
    }
  }

  const result = members.map((member) => {
    const amount = amountsByMember?.[member.memberId] ?? 0;
    assertInteger(amount, "nominal anggota", { min: 0 });
    return {
      memberId: member.memberId,
      userId: member.userId,
      itemsSubtotal: 0,
      adjustmentsShare: 0,
      discountShare: 0,
      amount,
    };
  });

  const finalSum = sum(result.map((member) => member.amount));
  if (finalSum !== total) {
    throw new SplitValidationError(
      `Total pembagian ${finalSum} tidak sama dengan total pengeluaran ${total}`,
      { finalSum, total, difference: total - finalSum },
    );
  }

  return {
    method: "custom",
    total,
    members: withPayable(result, payerUserId),
    totals: null,
    itemResult: null,
  };
}

/**
 * Item-based split with proportional adjustments.
 */
export function splitByItems({
  items,
  adjustments = {},
  allocations = [],
  members,
  payerUserId,
  requireFullAllocation = true,
}) {
  if (!Array.isArray(members) || members.length === 0) {
    throw new SplitValidationError("Pilih minimal satu anggota");
  }
  const memberIds = assertUniqueMemberIds(members.map((member) => member.memberId));
  const itemResult = buildItemAllocations({ items, allocations, memberIds });
  const totals = computeTotals(items, adjustments);

  if (requireFullAllocation && !itemResult.allAllocated) {
    throw new SplitValidationError(
      "Masih ada item yang belum dialokasikan",
      { unallocated: itemResult.unallocated },
    );
  }

  const extrasTotal = totals.tax + totals.service + totals.delivery + totals.tip + totals.other;
  const weights = memberIds.map((memberId) => itemResult.memberSubtotals[memberId] ?? 0);
  const extras = allocateProportional(extrasTotal, weights);
  const discounts = allocateProportional(totals.discount, weights);

  const result = members.map((member, index) => {
    const itemsSubtotal = itemResult.memberSubtotals[member.memberId] ?? 0;
    const adjustmentsShare = extras[index];
    const discountShare = discounts[index];
    const amount = itemsSubtotal + adjustmentsShare - discountShare;
    if (amount < 0) {
      throw new SplitValidationError("Bagian anggota tidak boleh negatif", {
        memberId: member.memberId,
        amount,
      });
    }
    return {
      memberId: member.memberId,
      userId: member.userId,
      itemsSubtotal,
      adjustmentsShare,
      discountShare,
      amount,
    };
  });

  const finalSum = sum(result.map((member) => member.amount));
  if (finalSum !== totals.total) {
    throw new SplitValidationError(
      `Total pembagian ${finalSum} tidak sama dengan total pengeluaran ${totals.total}`,
      { finalSum, total: totals.total, difference: totals.total - finalSum },
    );
  }

  return {
    method: "item",
    total: totals.total,
    totals,
    itemResult,
    members: withPayable(result, payerUserId),
  };
}

/**
 * Converts a split result into expense_allocations rows.
 * Members with amount 0 are skipped (no Rp0 bills).
 */
export function toExpenseAllocations({
  splitResult,
  expenseId,
  groupId,
  payerUserId,
  now,
  createId,
}) {
  const records = splitResult.members
    .filter((member) => member.amount > 0)
    .map((member) => {
      const isPayer = member.userId === payerUserId;
      return {
        id: createId("bil"),
        expenseId,
        groupId,
        memberId: member.memberId,
        payerUserId,
        itemsSubtotal: member.itemsSubtotal,
        adjustmentsShare: member.adjustmentsShare,
        discountShare: member.discountShare,
        amount: member.amount,
        payableAmount: isPayer ? 0 : member.amount,
        isPayerAllocation: isPayer,
        status: isPayer ? "verified" : "unpaid",
        currentPaymentId: null,
        paidAmount: 0,
        createdAt: now,
        updatedAt: now,
      };
    });

  const total = sum(records.map((record) => record.amount));
  if (total !== splitResult.total) {
    throw new SplitValidationError("Alokasi tagihan tidak sama dengan total", {
      total,
      expected: splitResult.total,
    });
  }
  return records;
}

/** Returns per-member summary from item allocations without computing taxes. */
export function summarizeItemAllocations(itemResult, members) {
  return members.map((member) => ({
    memberId: member.memberId,
    userId: member.userId,
    itemsSubtotal: itemResult.memberSubtotals[member.memberId] ?? 0,
    itemCount: itemResult.items.reduce(
      (count, item) => count + item.allocations.filter((allocation) => allocation.memberId === member.memberId).length,
      0,
    ),
  }));
}
