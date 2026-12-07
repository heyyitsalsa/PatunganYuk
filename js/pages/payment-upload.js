import "../../js/app.js";
import { getDb, query, requireViewer } from "../core/app-data.js";
import { mountTopbar } from "../components/shell.js";
import { showToast } from "../components/toast.js";
import { hydrateIcons, iconSvg } from "../components/icons.js";
import { compressImage, putMedia, validateImageFile } from "../core/media.js";
import { createId } from "../utils/id.js";
import { formatIDR } from "../utils/money.js";
import { primaryBankAccount } from "../services/selectors.js";
import { createPaymentRecord } from "../services/payment-engine.js";

let db;
let viewer;
let bill;
let expense;
let creditor;
let destination;
let file = null;
let previewUrl = null;

function setFile(selected) {
  try {
    validateImageFile(selected);
    file = selected;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(selected);
    const drop = document.getElementById("proof-drop");
    drop.classList.add("has-image");
    drop.innerHTML = `<img src="${previewUrl}" alt="Pratinjau bukti transfer">`;
    document.getElementById("proof-file").hidden = false;
    document.getElementById("proof-file-name").innerHTML = `${escapeHtml(selected.name)} <small>· ${Math.round(selected.size / 1024)} KB</small>`;
    document.querySelector("[data-form-error]").classList.remove("is-visible");
  } catch (error) {
    showToast(error.message ?? "File tidak valid.", { type: "danger" });
  }
}

function escapeHtml(value) {
  return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

async function submit() {
  const error = document.querySelector("[data-form-error]");
  if (!file) {
    error.textContent = "Unggah bukti pembayaran terlebih dahulu.";
    error.classList.add("is-visible");
    return;
  }
  if (!destination) {
    error.textContent = "Penerima belum mengatur rekening tujuan. Hubungi penerima terlebih dahulu.";
    error.classList.add("is-visible");
    return;
  }
  const button = document.getElementById("upload-submit");
  button.disabled = true;
  button.textContent = "Mengirim…";
  try {
    const compressed = await compressImage(file, { maxSize: 1600, quality: 0.84 });
    const mediaId = createId("med");
    await putMedia({
      id: mediaId,
      kind: "payment_proof",
      blob: compressed,
      mime: compressed.type || "image/jpeg",
      size: compressed.size,
      ownerUserId: viewer.id,
      createdAt: new Date().toISOString(),
    });

    const now = new Date().toISOString();
    const paymentId = createId("pay");
    const member = db.data.members.find((row) => row.id === bill.memberId);
    const billView = {
      id: bill.id,
      payableAmount: bill.payableAmount,
      status: bill.status,
      debtorUserId: member?.userId,
      payerUserId: bill.payerUserId,
      currentPaymentId: bill.currentPaymentId,
    };
    const previousCount = db.data.payments.filter((payment) => payment.allocationIds?.includes(bill.id)).length;
    const payment = createPaymentRecord({
      id: paymentId,
      groupId: bill.groupId,
      expenseId: bill.expenseId,
      bills: [billView],
      debtorUserId: viewer.id,
      toUserId: bill.payerUserId,
      destination,
      proofMediaId: mediaId,
      now,
      resubmissionCount: previousCount,
      payments: db.data.payments,
    });

    db.transaction((data) => {
      data.payments.push(payment);
      const allocation = data.expense_allocations.find((row) => row.id === bill.id);
      allocation.status = "pending";
      allocation.currentPaymentId = paymentId;
      allocation.updatedAt = now;
      data.activities.push({
        id: createId("act"),
        groupId: bill.groupId,
        actorUserId: viewer.id,
        type: "payment_submitted",
        entityType: "payment",
        entityId: paymentId,
        summaryKey: "activity_payment_submitted",
        params: { amount: bill.payableAmount },
        createdAt: now,
      });
      data.notifications.push({
        id: createId("ntf"),
        userId: bill.payerUserId,
        type: "proof_submitted",
        titleKey: "proof_submitted",
        bodyKey: "proof_submitted_body",
        params: {},
        title: "Bukti pembayaran baru",
        body: `${viewer.name} mengirim bukti untuk ${expense.title}.`,
        link: { page: "payments/verify", id: paymentId },
        groupId: bill.groupId,
        entityId: paymentId,
        isRead: false,
        actorUserId: viewer.id,
        createdAt: now,
      });
    });
    showToast("Bukti pembayaran berhasil dikirim.", { type: "success" });
    setTimeout(() => location.href = `confirm.html?payment=${paymentId}`, 450);
  } catch (err) {
    error.textContent = err.message;
    error.classList.add("is-visible");
    button.disabled = false;
    button.textContent = "Kirim Konfirmasi";
  }
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  bill = db.find("expense_allocations", query("bill"));
  if (!bill) {
    document.getElementById("main").innerHTML = `<div class="state state--error"><h1 class="state__title">Tagihan tidak ditemukan</h1><div class="state__actions"><a class="btn btn--primary btn--block" href="index.html">Kembali</a></div></div>`;
    return;
  }
  expense = db.find("expenses", bill.expenseId);
  creditor = db.data.users.find((user) => user.id === bill.payerUserId);
  destination = primaryBankAccount(db.data, bill.payerUserId);
  const member = db.data.members.find((row) => row.id === bill.memberId);
  if (member?.userId !== viewer.id) {
    location.replace("index.html");
    return;
  }
  if (bill.status === "pending" || bill.status === "verified") {
    location.replace(`status.html?bill=${bill.id}`);
    return;
  }

  mountTopbar({ title: bill.status === "rejected" ? "Unggah Ulang Bukti" : "Kirim Bukti Pembayaran", backHref: `transfer.html?bill=${bill.id}` });
  if (bill.status === "rejected") {
    const previous = db.find("payments", bill.currentPaymentId);
    const callout = document.createElement("div");
    callout.className = "callout callout--danger";
    callout.style.marginBottom = "14px";
    callout.innerHTML = `<span data-icon="alert-circle" data-icon-size="18"></span><span><strong>Bukti sebelumnya ditolak.</strong><br>${escapeHtml(previous?.rejectionReason ?? "Alasan penolakan belum tersedia.")}</span>`;
    document.getElementById("main").prepend(callout);
    hydrateIcons(callout);
  }
  hydrateIcons(document);
  document.getElementById("upload-amount").value = formatIDR(bill.payableAmount);
  document.getElementById("upload-date").value = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date());
  document.getElementById("upload-payee").textContent = creditor?.name ?? "Penerima";
  document.getElementById("upload-destination").textContent = destination ? `${destination.bankName} · ${destination.accountNumber}` : "Belum diatur";
  document.getElementById("upload-amount-hint").textContent = `Sesuai tagihan ${expense.title}.`;

  document.getElementById("pick-proof").addEventListener("click", () => document.getElementById("proof-input").click());
  document.getElementById("replace-proof")?.addEventListener("click", () => document.getElementById("proof-input").click());
  document.getElementById("proof-input").addEventListener("change", (event) => {
    const selected = event.target.files?.[0];
    if (selected) setFile(selected);
  });
  document.getElementById("upload-submit").addEventListener("click", submit);
}

boot();
