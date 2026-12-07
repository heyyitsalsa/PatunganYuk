import test from "node:test";
import assert from "node:assert/strict";
import {
  approvePayment,
  computeProgress,
  createPaymentRecord,
  rejectPayment,
  resubmissionCountFor,
} from "../js/services/payment-engine.js";

const now = "2026-12-05T10:00:00.000Z";
const destination = {
  bankAccountId: "bnk_1",
  bankName: "Bank Nusantara",
  accountNumber: "1234567890",
  accountHolder: "Naya Putri",
};

function baseBill(overrides = {}) {
  return {
    id: "b1",
    payableAmount: 45000,
    status: "unpaid",
    debtorUserId: "u2",
    payerUserId: "u1",
    currentPaymentId: null,
    ...overrides,
  };
}

function newPayment(bills = [baseBill()], extra = {}) {
  return createPaymentRecord({
    id: "pay_1",
    groupId: "g1",
    expenseId: "e1",
    bills,
    debtorUserId: "u2",
    toUserId: "u1",
    destination,
    proofMediaId: "med_1",
    now,
    ...extra,
  });
}

test("creates a pending payment and snapshots the destination", () => {
  const payment = newPayment();
  assert.equal(payment.status, "pending");
  assert.equal(payment.amount, 45000);
  assert.deepEqual(payment.allocationIds, ["b1"]);
  assert.equal(payment.destination.accountNumber, "1234567890");
});

test("rejects a submission without proof", () => {
  assert.throws(
    () => newPayment([baseBill()], { proofMediaId: null }),
    /Bukti pembayaran wajib/,
  );
});

test("rejects a duplicate pending payment", () => {
  const payment = newPayment();
  assert.throws(
    () => newPayment([baseBill()], { payments: [payment] }),
    /menunggu verifikasi/,
  );
});

test("approve marks bills verified exactly once", () => {
  const payment = newPayment();
  const pendingBill = baseBill({ status: "pending", currentPaymentId: payment.id });
  const approved = approvePayment({
    payment,
    bills: [pendingBill],
    reviewerUserId: "u1",
    now,
  });
  assert.equal(approved.payment.status, "verified");
  assert.equal(approved.bills[0].status, "verified");
  assert.equal(approved.bills[0].paidAmount, 45000);

  assert.throws(
    () => approvePayment({
      payment: approved.payment,
      bills: approved.bills,
      reviewerUserId: "u1",
      now,
    }),
    /tidak sedang menunggu/,
  );
});

test("only the payee can verify", () => {
  const payment = newPayment();
  const pendingBill = baseBill({ status: "pending", currentPaymentId: payment.id });
  assert.throws(
    () => approvePayment({ payment, bills: [pendingBill], reviewerUserId: "u2", now }),
    /Hanya penerima/,
  );
});

test("rejection requires a meaningful reason", () => {
  const payment = newPayment();
  const pendingBill = baseBill({ status: "pending", currentPaymentId: payment.id });
  assert.throws(
    () => rejectPayment({ payment, bills: [pendingBill], reviewerUserId: "u1", reason: "no", now }),
    /minimal 5 karakter/,
  );
  const rejected = rejectPayment({
    payment,
    bills: [pendingBill],
    reviewerUserId: "u1",
    reason: "Nominal transfer tidak sesuai tagihan.",
    now,
  });
  assert.equal(rejected.payment.status, "rejected");
  assert.equal(rejected.bills[0].status, "rejected");
  assert.equal(rejected.bills[0].paidAmount, 0);
});

test("rejected bill can be resubmitted as a new payment", () => {
  const rejectedBill = baseBill({ status: "rejected", currentPaymentId: "pay_old" });
  const payment = createPaymentRecord({
    id: "pay_2",
    groupId: "g1",
    expenseId: "e1",
    bills: [rejectedBill],
    debtorUserId: "u2",
    toUserId: "u1",
    destination,
    proofMediaId: "med_2",
    now,
    resubmissionCount: 1,
  });
  assert.equal(payment.status, "pending");
  assert.equal(payment.resubmissionCount, 1);
});

test("progress counts only verified bills", () => {
  const progress = computeProgress([
    baseBill({ id: "b1", payableAmount: 45000, status: "verified" }),
    baseBill({ id: "b2", payableAmount: 25000, status: "pending" }),
    baseBill({ id: "b3", payableAmount: 30000, status: "rejected" }),
    baseBill({ id: "b4", payableAmount: 20000, status: "unpaid" }),
  ]);
  assert.deepEqual(progress, {
    total: 120000,
    verified: 45000,
    pending: 25000,
    rejected: 30000,
    unpaid: 20000,
    outstanding: 75000,
    percent: 38,
  });
});

test("resubmissionCountFor counts prior payments touching a bill", () => {
  const count = resubmissionCountFor(
    ["b1"],
    [
      { allocationIds: ["b1"] },
      { allocationIds: ["b1"] },
      { allocationIds: ["b2"] },
    ],
  );
  assert.equal(count, 2);
});
