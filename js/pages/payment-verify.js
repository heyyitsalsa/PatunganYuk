import "../../js/app.js";
import { getDb, onDataChange, query, requireViewer } from "../core/app-data.js";
import { mountTopbar } from "../components/shell.js";
import { confirmDialog, openOverlay } from "../components/modal.js";
import { showToast } from "../components/toast.js";
import { hydrateIcons, iconSvg } from "../components/icons.js";
import { avatarHtml, escapeHtml } from "../utils/dom.js";
import { formatIDR } from "../utils/money.js";
import { formatDateID } from "../utils/date.js";
import { createId } from "../utils/id.js";
import { getMediaUrl } from "../core/media.js";
import { approvePayment, rejectPayment } from "../services/payment-engine.js";

let db;
let viewer;
let payment;
let bills;
let billViews;
let bill;

function updateRecords(updatedPayment, updatedBills, type, reason = null) {
  const now = new Date().toISOString();
  const fromUser = db.data.users.find((user) => user.id === payment.fromUserId);
  db.transaction((data) => {
    const pIndex = data.payments.findIndex((row) => row.id === payment.id);
    if (pIndex >= 0) data.payments[pIndex] = updatedPayment;
    for (const updatedBill of updatedBills) {
      const bIndex = data.expense_allocations.findIndex((row) => row.id === updatedBill.id);
      if (bIndex >= 0) data.expense_allocations[bIndex] = { ...data.expense_allocations[bIndex], ...updatedBill };
    }
    data.activities.push({
      id: createId("act"),
      groupId: payment.groupId,
      actorUserId: viewer.id,
      type,
      entityType: "payment",
      entityId: payment.id,
      summaryKey: type === "payment_approved" ? "activity_payment_approved" : "activity_payment_rejected",
      params: { name: fromUser?.name ?? "Anggota" },
      createdAt: now,
    });
    data.notifications.push({
      id: createId("ntf"),
      userId: payment.fromUserId,
      type: type === "payment_approved" ? "payment_approved" : "payment_rejected",
      titleKey: type,
      bodyKey: `${type}_body`,
      params: {},
      title: type === "payment_approved" ? "Pembayaran disetujui" : "Pembayaran ditolak",
      body: type === "payment_approved"
        ? `${viewer.name} menyetujui pembayaranmu sebesar ${formatIDR(payment.amount)}.`
        : `${viewer.name} menolak bukti pembayaran. Alasan: ${reason}`,
      link: { page: "payments/status", id: payment.id },
      groupId: payment.groupId,
      entityId: payment.id,
      isRead: false,
      actorUserId: viewer.id,
      createdAt: now,
    });
  });
}

async function approve() {
  const confirmed = await confirmDialog({
    title: "Setujui pembayaran?",
    message: "Status tagihan akan berubah menjadi Sudah Bayar dan progress grup diperbarui.",
    confirmLabel: "Setujui",
  });
  if (!confirmed) return;
  try {
    const result = approvePayment({ payment, bills: billViews, reviewerUserId: viewer.id, now: new Date().toISOString() });
    updateRecords(result.payment, result.bills, "payment_approved");
    showToast("Pembayaran disetujui.", { type: "success" });
    setTimeout(() => location.href = `status.html?bill=${bill.id}&payment=${payment.id}`, 450);
  } catch (error) {
    showToast(error.message ?? "Gagal menyetujui pembayaran.", { type: "danger" });
  }
}

function reject() {
  const overlay = openOverlay({
    title: "Tolak pembayaran?",
    body: `<p>Alasan penolakan wajib diisi agar pengirim tahu apa yang harus diperbaiki.</p>
      <div class="field" style="margin-top:14px"><label class="field__label" for="reject-reason">Alasan penolakan</label><textarea class="input input--invalid" id="reject-reason" placeholder="Contoh: nominal transfer tidak sesuai tagihan" aria-invalid="true"></textarea><p class="field__hint">Minimal 5 karakter.</p></div>`,
    actions: [
      { label: "Batal", variant: "outline" },
      {
        label: "Tolak pembayaran",
        variant: "danger-solid",
        onClick: () => {
          const reason = overlay.root.querySelector("#reject-reason").value.trim();
          if (reason.length < 5) {
            showToast("Alasan penolakan wajib diisi minimal 5 karakter.", { type: "warning" });
            return false;
          }
          try {
            const result = rejectPayment({ payment, bills: billViews, reviewerUserId: viewer.id, reason, now: new Date().toISOString() });
            updateRecords(result.payment, result.bills, "payment_rejected", reason);
            showToast("Pembayaran ditolak.", { type: "info" });
            setTimeout(() => location.href = `status.html?bill=${bill.id}&payment=${payment.id}`, 450);
            return true;
          } catch (error) {
            showToast(error.message ?? "Gagal menolak pembayaran.", { type: "danger" });
            return false;
          }
        },
      },
    ],
  });
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  payment = db.find("payments", query("payment"));
  if (!payment) {
    document.getElementById("verify-content").innerHTML = `<div class="state state--error"><h1 class="state__title">Pembayaran tidak ditemukan</h1></div>`;
    return;
  }
  bill = db.data.expense_allocations.find((row) => row.id === payment.allocationIds?.[0]);
  const expense = db.find("expenses", payment.expenseId);
  const group = db.find("groups", payment.groupId);
  const member = db.data.members.find((row) => row.id === bill?.memberId);
  const debtor = db.data.users.find((user) => user.id === member?.userId);
  mountTopbar({ title: "Verifikasi Pembayaran", backHref: "index.html" });

  const isExpensePayer = expense?.payerUserId === viewer.id;
  const isBillPayee = bill?.payerUserId === viewer.id;
  if (payment.toUserId !== viewer.id || !isExpensePayer || !isBillPayee) {
    document.getElementById("verify-content").innerHTML = `<div class="state state--error"><div class="state__icon">!</div><h1 class="state__title">Bukan penerima pembayaran</h1><p class="state__text">Hanya penanggung dana pada pengeluaran ini yang dapat memverifikasi bukti pembayaran.</p><div class="state__actions"><a class="btn btn--primary btn--block" href="index.html">Kembali ke tagihan</a></div></div>`;
    return;
  }
  if (payment.status !== "pending") {
    location.replace(`status.html?bill=${bill?.id ?? ""}&payment=${payment.id}`);
    return;
  }

  bills = [bill];
  billViews = bills.map((row) => ({
    id: row.id,
    payableAmount: row.payableAmount,
    status: row.status,
    debtorUserId: member?.userId,
    payerUserId: row.payerUserId,
    currentPaymentId: row.currentPaymentId,
  }));

  let proofHtml = `<div class="proof-paper">
    <div class="proof-paper__brand">BUKTI TRANSFER</div>
    <p class="proof-paper__meta">${escapeHtml(payment.destination.bankName)} • ${escapeHtml(payment.destination.accountNumber)}</p>
    <strong class="proof-paper__amount">${formatIDR(payment.amount)}</strong>
    <span class="badge badge--paid">Berhasil</span>
    <p class="proof-paper__meta">${escapeHtml(debtor?.name ?? "Pengirim")} → ${escapeHtml(payment.destination.accountHolder)}</p>
  </div>`;
  if (payment.proofMediaId) {
    try {
      const url = await getMediaUrl(payment.proofMediaId);
      if (url) proofHtml = `<img src="${url}" alt="Bukti pembayaran dari ${escapeHtml(debtor?.name ?? "pengirim")}">`;
    } catch {
      // keep placeholder
    }
  }

  document.getElementById("verify-content").innerHTML = `
    <div class="detail-card">
      <div class="cluster" style="gap:10px">
        ${avatarHtml(debtor?.name ?? "?", { size: "lg", user: debtor })}
        <div style="flex:1"><p class="card__meta">Pembayaran dari</p><p class="card__title">${escapeHtml(debtor?.name ?? "Pengirim")}</p><p class="card__meta">Untuk ${escapeHtml(expense?.title ?? "pengeluaran")}</p></div>
        <span class="badge badge--pending">Menunggu</span>
      </div>
    </div>
    <div class="proof-viewer">${proofHtml}<button class="proof-viewer__zoom" type="button" id="zoom-proof"><span data-icon="eye" data-icon-size="14"></span> Lihat penuh</button></div>
    <div class="detail-card" style="margin-top:10px">
      <div class="detail-row"><span>Nominal tagihan</span><strong>${formatIDR(bill.payableAmount)}</strong></div>
      <div class="detail-row"><span>Nominal transfer</span><strong class="text-success">${formatIDR(payment.amount)}</strong></div>
      <div class="detail-row"><span>Rekening tujuan</span><strong>${escapeHtml(payment.destination.bankName)} · ${escapeHtml(payment.destination.accountNumber)}</strong></div>
      <div class="detail-row"><span>Waktu dikirim</span><strong>${formatDateID(payment.submittedAt)}</strong></div>
      <div class="detail-row"><span>Pengeluaran</span><strong>${escapeHtml(expense?.title ?? "-")} · ${escapeHtml(group?.name ?? "-")}</strong></div>
    </div>
    <div class="callout callout--success" style="margin-top:12px"><span data-icon="check-circle" data-icon-size="18"></span><span>Nominal transfer sesuai dengan tagihan.</span></div>
    <div class="verify-actions">
      <button class="btn btn--outline" type="button" id="reject-payment" style="color:var(--color-danger-700);border-color:#f2c4c4">Tolak</button>
      <button class="btn btn--primary" type="button" id="approve-payment">Setujui</button>
    </div>
    <p class="card__meta text-center" style="margin-top:12px">Setelah disetujui, status tagihan tidak dapat dikembalikan.</p>`;
  hydrateIcons(document.getElementById("verify-content"));
  document.getElementById("approve-payment").addEventListener("click", approve);
  document.getElementById("reject-payment").addEventListener("click", reject);
  document.getElementById("zoom-proof")?.addEventListener("click", () => {
    openOverlay({
      title: "Bukti pembayaran",
      body: `<div class="proof-viewer" style="margin:0">${proofHtml}</div>`,
      actions: [{ label: "Tutup", variant: "primary" }],
    });
  });

  onDataChange(() => {
    const latest = db.find("payments", payment.id);
    if (latest && latest.status !== "pending") {
      location.replace(`status.html?bill=${bill?.id ?? ""}&payment=${payment.id}`);
    }
  });
}

boot();
