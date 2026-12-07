/**
 * PatunganYuk — payment state machine (pure).
 *
 * unpaid ──submit──> pending ──approve──> verified
 *                      └──reject──> rejected ──resubmit──> pending
 */

import { assertInteger, sum } from "../utils/money.js";

export class PaymentValidationError extends RangeError {
  constructor(message, details = {}) {
    super(message);
    this.name = "PaymentValidationError";
    this.details = details;
  }
}

export const BILL_STATUS = Object.freeze({
  UNPAID: "unpaid",
  PENDING: "pending",
  VERIFIED: "verified",
  REJECTED: "rejected",
});

export const PAYMENT_STATUS = Object.freeze({
  PENDING: "pending",
  VERIFIED: "verified",
  REJECTED: "rejected",
});

function assertBillShape(bill) {
  if (!bill || typeof bill.id !== "string") throw new PaymentValidationError("Tagihan tidak valid");
  assertInteger(bill.payableAmount, "payableAmount", { min: 1 });
}

export function pendingPaymentFor(billId, payments) {
  return payments.find(
    (payment) => payment.status === PAYMENT_STATUS.PENDING && payment.allocationIds?.includes(billId),
  );
}

export function resubmissionCountFor(billIds, payments) {
  const set = new Set(billIds);
  return payments.filter((payment) =>
    (payment.allocationIds ?? []).some((id) => set.has(id)),
  ).length;
}

export function validateSubmission({ bills, debtorUserId, proofMediaId, payments = [] }) {
  if (!Array.isArray(bills) || bills.length === 0) {
    throw new PaymentValidationError("Pilih minimal satu tagihan");
  }
  bills.forEach(assertBillShape);
  if (!debtorUserId) throw new PaymentValidationError("Pengirim tidak valid");

  for (const bill of bills) {
    if (bill.debtorUserId !== debtorUserId) {
      throw new PaymentValidationError("Tagihan bukan milik pengirim");
    }
    if (bill.status !== BILL_STATUS.UNPAID && bill.status !== BILL_STATUS.REJECTED) {
      throw new PaymentValidationError("Tagihan ini tidak dapat dibayar pada status saat ini");
    }
    if (pendingPaymentFor(bill.id, payments)) {
      throw new PaymentValidationError("Sudah ada bukti pembayaran yang menunggu verifikasi");
    }
  }

  if (!proofMediaId || typeof proofMediaId !== "string") {
    throw new PaymentValidationError("Bukti pembayaran wajib diunggah");
  }

  const amount = sum(bills.map((bill) => bill.payableAmount));
  if (amount <= 0) throw new PaymentValidationError("Nominal pembayaran harus lebih dari Rp0");
  return { amount };
}

export function createPaymentRecord({
  id,
  groupId,
  expenseId,
  bills,
  debtorUserId,
  toUserId,
  destination,
  proofMediaId,
  now,
  transferRef,
  resubmissionCount = 0,
  payments = [],
}) {
  const { amount } = validateSubmission({ bills, debtorUserId, proofMediaId, payments });
  if (!toUserId) throw new PaymentValidationError("Penerima pembayaran tidak valid");
  if (!destination?.accountNumber) {
    throw new PaymentValidationError("Rekening tujuan tidak tersedia");
  }
  if (bills.some((bill) => bill.payerUserId !== toUserId)) {
    throw new PaymentValidationError("Penerima pembayaran tidak sesuai tagihan");
  }

  return {
    id,
    groupId,
    expenseId,
    allocationIds: bills.map((bill) => bill.id),
    fromUserId: debtorUserId,
    toUserId,
    amount,
    destination: {
      bankAccountId: destination.bankAccountId ?? null,
      bankName: destination.bankName,
      accountNumber: destination.accountNumber,
      accountHolder: destination.accountHolder,
    },
    proofMediaId,
    status: PAYMENT_STATUS.PENDING,
    submittedAt: now,
    reviewedAt: null,
    reviewedBy: null,
    rejectionReason: null,
    resubmissionCount,
    transferRef: transferRef ?? `TRX-${id}`,
    createdAt: now,
    updatedAt: now,
  };
}

function assertReviewable(payment, bills, reviewerUserId) {
  if (!payment || payment.status !== PAYMENT_STATUS.PENDING) {
    throw new PaymentValidationError("Pembayaran tidak sedang menunggu verifikasi");
  }
  if (reviewerUserId !== payment.toUserId) {
    throw new PaymentValidationError("Hanya penerima pembayaran yang dapat memverifikasi");
  }
  if (!Array.isArray(bills) || bills.length !== payment.allocationIds.length) {
    throw new PaymentValidationError("Data tagihan tidak cocok dengan pembayaran");
  }
  for (const bill of bills) {
    assertBillShape(bill);
    if (bill.status !== BILL_STATUS.PENDING) {
      throw new PaymentValidationError("Tagihan tidak berada pada status menunggu verifikasi");
    }
    if (bill.currentPaymentId !== payment.id) {
      throw new PaymentValidationError("Tagihan terkait pembayaran lain");
    }
    if (bill.debtorUserId !== payment.fromUserId || bill.payerUserId !== payment.toUserId) {
      throw new PaymentValidationError("Pengirim atau penerima tagihan tidak cocok");
    }
  }
  const total = sum(bills.map((bill) => bill.payableAmount));
  if (total !== payment.amount) {
    throw new PaymentValidationError("Nominal pembayaran tidak sama dengan total tagihan", {
      payment: payment.amount,
      bills: total,
    });
  }
}

export function approvePayment({ payment, bills, reviewerUserId, now }) {
  assertReviewable(payment, bills, reviewerUserId);
  const updatedPayment = {
    ...payment,
    status: PAYMENT_STATUS.VERIFIED,
    reviewedAt: now,
    reviewedBy: reviewerUserId,
    rejectionReason: null,
    updatedAt: now,
  };
  const updatedBills = bills.map((bill) => ({
    ...bill,
    status: BILL_STATUS.VERIFIED,
    paidAmount: bill.payableAmount,
    currentPaymentId: payment.id,
    updatedAt: now,
  }));
  return { payment: updatedPayment, bills: updatedBills };
}

export function rejectPayment({ payment, bills, reviewerUserId, reason, now }) {
  assertReviewable(payment, bills, reviewerUserId);
  const rejectionReason = String(reason ?? "").trim();
  if (rejectionReason.length < 5) {
    throw new PaymentValidationError("Alasan penolakan wajib diisi minimal 5 karakter");
  }
  const updatedPayment = {
    ...payment,
    status: PAYMENT_STATUS.REJECTED,
    reviewedAt: now,
    reviewedBy: reviewerUserId,
    rejectionReason,
    updatedAt: now,
  };
  const updatedBills = bills.map((bill) => ({
    ...bill,
    status: BILL_STATUS.REJECTED,
    paidAmount: 0,
    currentPaymentId: payment.id,
    updatedAt: now,
  }));
  return { payment: updatedPayment, bills: updatedBills };
}

export function computeProgress(bills) {
  const total = sum(bills.map((bill) => bill.payableAmount ?? 0));
  const verified = sum(
    bills.filter((bill) => bill.status === BILL_STATUS.VERIFIED).map((bill) => bill.payableAmount ?? 0),
  );
  const pending = sum(
    bills.filter((bill) => bill.status === BILL_STATUS.PENDING).map((bill) => bill.payableAmount ?? 0),
  );
  const rejected = sum(
    bills.filter((bill) => bill.status === BILL_STATUS.REJECTED).map((bill) => bill.payableAmount ?? 0),
  );
  const unpaid = sum(
    bills.filter((bill) => bill.status === BILL_STATUS.UNPAID).map((bill) => bill.payableAmount ?? 0),
  );
  return {
    total,
    verified,
    pending,
    rejected,
    unpaid,
    outstanding: pending + rejected + unpaid,
    percent: total === 0 ? 0 : Math.round((verified / total) * 100),
  };
}

export function canReview(payment, userId) {
  return Boolean(
    payment &&
      payment.status === PAYMENT_STATUS.PENDING &&
      userId &&
      payment.toUserId === userId,
  );
}
