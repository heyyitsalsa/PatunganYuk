import test from "node:test";
import assert from "node:assert/strict";
import {
  buildItemAllocations,
  splitByItems,
  splitCustom,
  splitEqual,
  toExpenseAllocations,
} from "../js/services/split-engine.js";
import { sum } from "../js/utils/money.js";

const members = [
  { memberId: "m1", userId: "u1" },
  { memberId: "m2", userId: "u2" },
  { memberId: "m3", userId: "u3" },
];

function byMember(result) {
  return Object.fromEntries(result.members.map((member) => [member.memberId, member]));
}

test("brief example: 115.000 split by items", () => {
  const items = [
    { id: "nasi", name: "Nasi Goreng", qty: 1, unitPrice: 35000 },
    { id: "ayam", name: "Ayam Bakar", qty: 1, unitPrice: 45000 },
    { id: "teh", name: "Es Teh", qty: 1, unitPrice: 10000 },
    { id: "kentang", name: "Kentang Goreng", qty: 1, unitPrice: 25000 },
  ];
  const result = splitByItems({
    items,
    members,
    payerUserId: "u1",
    allocations: [
      { itemId: "nasi", memberId: "m1", mode: "quantity", units: 1 },
      { itemId: "teh", memberId: "m1", mode: "quantity", units: 1 },
      { itemId: "ayam", memberId: "m2", mode: "quantity", units: 1 },
      { itemId: "kentang", memberId: "m3", mode: "quantity", units: 1 },
    ],
  });

  const map = byMember(result);
  assert.equal(result.total, 115000);
  assert.equal(map.m1.amount, 45000);
  assert.equal(map.m2.amount, 45000);
  assert.equal(map.m3.amount, 25000);
  assert.equal(map.m1.payableAmount, 0);
  assert.equal(map.m2.payableAmount, 45000);
  assert.equal(map.m3.payableAmount, 25000);
  assert.equal(sum(result.members.map((member) => member.amount)), 115000);
  assert.equal(result.itemResult.allAllocated, true);
});

test("shared item is split once, not charged twice", () => {
  const items = [{ id: "kentang", name: "Kentang", qty: 1, unitPrice: 25000 }];
  const result = splitByItems({
    items,
    members: members.slice(0, 2),
    payerUserId: "u1",
    allocations: [
      { itemId: "kentang", memberId: "m1", mode: "shared", units: 1, weight: 1, shareGroupId: "s1" },
      { itemId: "kentang", memberId: "m2", mode: "shared", units: 1, weight: 1, shareGroupId: "s1" },
    ],
  });
  const map = byMember(result);
  assert.equal(map.m1.amount, 12500);
  assert.equal(map.m2.amount, 12500);
  assert.equal(result.total, 25000);
});

test("quantity allocation respects available units", () => {
  const items = [{ id: "teh", name: "Es Teh", qty: 3, unitPrice: 10000 }];
  const result = splitByItems({
    items,
    members,
    payerUserId: "u1",
    allocations: [
      { itemId: "teh", memberId: "m1", mode: "quantity", units: 2 },
      { itemId: "teh", memberId: "m2", mode: "quantity", units: 1 },
    ],
  });
  const map = byMember(result);
  assert.equal(map.m1.amount, 20000);
  assert.equal(map.m2.amount, 10000);
  assert.equal(result.itemResult.allAllocated, true);
});

test("over-allocation is rejected", () => {
  const items = [{ id: "teh", name: "Es Teh", qty: 3, unitPrice: 10000 }];
  assert.throws(
    () => buildItemAllocations({
      items,
      memberIds: ["m1", "m2"],
      allocations: [
        { itemId: "teh", memberId: "m1", mode: "quantity", units: 2 },
        { itemId: "teh", memberId: "m2", mode: "quantity", units: 2 },
      ],
    }),
    /melebihi stok/,
  );
});

test("tax and discount are proportional to item subtotals", () => {
  const items = [
    { id: "a", name: "A", qty: 1, unitPrice: 50000 },
    { id: "b", name: "B", qty: 1, unitPrice: 30000 },
    { id: "c", name: "C", qty: 1, unitPrice: 20000 },
  ];
  const result = splitByItems({
    items,
    members,
    payerUserId: "u1",
    adjustments: { taxAmount: 10000 },
    allocations: [
      { itemId: "a", memberId: "m1", mode: "quantity", units: 1 },
      { itemId: "b", memberId: "m2", mode: "quantity", units: 1 },
      { itemId: "c", memberId: "m3", mode: "quantity", units: 1 },
    ],
  });
  const map = byMember(result);
  assert.equal(map.m1.amount, 55000);
  assert.equal(map.m2.amount, 33000);
  assert.equal(map.m3.amount, 22000);
  assert.equal(result.total, 110000);
});

test("unallocated items block a final split", () => {
  const items = [
    { id: "a", name: "A", qty: 1, unitPrice: 10000 },
    { id: "b", name: "B", qty: 1, unitPrice: 20000 },
  ];
  assert.throws(
    () => splitByItems({
      items,
      members,
      payerUserId: "u1",
      allocations: [{ itemId: "a", memberId: "m1", mode: "quantity", units: 1 }],
    }),
    /belum dialokasikan/,
  );
});

test("shared blocks count their units once", () => {
  const items = [{ id: "kentang", name: "Kentang", qty: 2, unitPrice: 25000 }];
  const result = splitByItems({
    items,
    members,
    payerUserId: "u1",
    allocations: [
      { itemId: "kentang", memberId: "m1", mode: "shared", units: 1, weight: 1, shareGroupId: "s1" },
      { itemId: "kentang", memberId: "m2", mode: "shared", units: 1, weight: 1, shareGroupId: "s1" },
      { itemId: "kentang", memberId: "m3", mode: "quantity", units: 1 },
    ],
  });
  assert.equal(result.itemResult.items[0].allocatedUnits, 2);
  assert.equal(result.itemResult.allAllocated, true);
  assert.equal(result.total, 50000);
});

test("shared block with weights sums exactly", () => {
  const items = [{ id: "kentang", name: "Kentang", qty: 2, unitPrice: 25000 }];
  const result = splitByItems({
    items,
    members: members.slice(0, 2),
    payerUserId: "u1",
    allocations: [
      { itemId: "kentang", memberId: "m1", mode: "shared", units: 2, weight: 2, shareGroupId: "s1" },
      { itemId: "kentang", memberId: "m2", mode: "shared", units: 2, weight: 1, shareGroupId: "s1" },
    ],
  });
  assert.equal(sum(result.members.map((member) => member.amount)), 50000);
  assert.equal(byMember(result).m1.amount, 33333);
  assert.equal(byMember(result).m2.amount, 16667);
});

test("equal split handles rounding", () => {
  const result = splitEqual({ total: 100000, members, payerUserId: "u1" });
  assert.deepEqual(result.members.map((member) => member.amount), [33334, 33333, 33333]);
  assert.equal(result.members[0].payableAmount, 0);
});

test("manual split must match the total", () => {
  const result = splitCustom({
    total: 90000,
    members,
    payerUserId: "u1",
    amountsByMember: { m1: 30000, m2: 30000, m3: 30000 },
  });
  assert.equal(sum(result.members.map((member) => member.amount)), 90000);

  assert.throws(
    () => splitCustom({
      total: 90000,
      members,
      payerUserId: "u1",
      amountsByMember: { m1: 30000, m2: 30000, m3: 29999 },
    }),
    /tidak sama/,
  );
});

test("toExpenseAllocations skips zero bills and marks the payer settled", () => {
  const split = splitByItems({
    items: [{ id: "a", name: "A", qty: 1, unitPrice: 10000 }],
    members,
    payerUserId: "u1",
    allocations: [{ itemId: "a", memberId: "m1", mode: "quantity", units: 1 }],
  });
  const records = toExpenseAllocations({
    splitResult: split,
    expenseId: "e1",
    groupId: "g1",
    payerUserId: "u1",
    now: "2026-12-05T00:00:00.000Z",
    createId: (() => {
      let n = 0;
      return (prefix) => `${prefix}_${++n}`;
    })(),
  });
  assert.equal(records.length, 1);
  assert.equal(records[0].amount, 10000);
  assert.equal(records[0].payableAmount, 0);
  assert.equal(records[0].isPayerAllocation, true);
  assert.equal(records[0].status, "verified");
});

test("extras allocate equally when every item is free", () => {
  const items = [{ id: "free", name: "Free", qty: 1, unitPrice: 0 }];
  const result = splitByItems({
    items,
    members,
    payerUserId: "u1",
    adjustments: { taxAmount: 10000 },
    allocations: [{ itemId: "free", memberId: "m1", mode: "quantity", units: 1 }],
  });
  assert.equal(sum(result.members.map((member) => member.amount)), 10000);
  assert.deepEqual(result.members.map((member) => member.amount), [3334, 3333, 3333]);
});
