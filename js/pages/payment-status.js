import "../../js/app.js";
import { getDb, onDataChange, query, requireViewer, badgeFor } from "../core/app-data.js";
import { mountTopbar } from "../components/shell.js";
import { showToast } from "../components/toast.js";
import { hydrateIcons, iconSvg } from "../components/icons.js";
import { avatarHtml, escapeHtml } from "../utils/dom.js";
import { formatIDR } from "../utils/money.js";
import { formatDateID } from "../utils/date.js";
import { sendPaymentReminders } from "../services/reminders.js";

let db;
let viewer;
let suppressLocalRefresh = false;

function renderBillMode() {
  let bill = db.find("expense_allocations", query("bill"));
  let payment = query("payment") ? db.find("payments", query("payment")) : null;
  if (!bill && payment?.allocationIds?.[0]) bill = db.find("expense_allocations", payment.allocationIds[0]);
  if (!payment && bill?.currentPaymentId) payment = db.find("payments", bill.currentPaymentId);
  if (!bill || !payment) {
    document.getElementById("status-content").innerHTML = `<div class="state state--error"><h1 class="state__title">Status tidak ditemukan</h1><div class="state__actions"><a class="btn btn--primary btn--block" href="index.html">Kembali ke tagihan</a></div></div>`;
    return;
  }
  const expense = db.find("expenses", payment.expenseId);
  const group = db.find("groups", payment.groupId);
  const creditor = db.data.users.find((user) => user.id === payment.toUserId);
  const status = payment.status;
  const state = status === "verified" ? "success" : status === "rejected" ? "error" : "empty";
  const title = status === "verified" ? "Satu tagihan beres!" : status === "rejected" ? "Bukti perlu diperbaiki" : `Tinggal tunggu ${creditor?.name?.split(/\s+/)[0] ?? "penerima"}`;
  const subtitle = status === "verified"
    ? `${creditor?.name ?? "Penerima"} sudah menyetujui transfermu untuk ${expense?.title ?? "pengeluaran"}.`
    : status === "rejected"
      ? "Bukti pembayaran ditolak. Periksa alasan dan unggah ulang bukti yang benar."
      : "Pembayaran belum dinyatakan lunas sampai penerima menyetujuinya.";
  const icon = status === "verified" ? "check" : status === "rejected" ? "alert-triangle" : "clock";
  const badge = status === "verified" ? '<span class="badge badge--paid">Sudah Bayar</span>' : status === "rejected" ? '<span class="badge badge--rejected">Ditolak</span>' : '<span class="badge badge--pending">Menunggu Verifikasi</span>';

  document.getElementById("status-content").innerHTML = `
    <div class="state state--${state}" style="background:transparent;padding-top:6px">
      <div class="state__icon" style="background:${status === "verified" ? "var(--color-primary-50)" : status === "rejected" ? "var(--color-danger-50)" : "var(--color-purple-50)"};color:${status === "rejected" ? "var(--color-danger-700)" : status === "verified" ? "var(--color-primary-700)" : "var(--color-purple-700)"}">${iconSvg(icon, { size: 34 })}</div>
      ${badge}
      <h1 class="state__title" style="font-size:24px">${escapeHtml(title)}</h1>
      <p class="state__text">${escapeHtml(subtitle)}</p>
    </div>
    ${status === "rejected" ? `<div class="callout callout--danger" style="margin-top:14px"><span data-icon="info" data-icon-size="18"></span><span><strong>Alasan penolakan dari ${escapeHtml(creditor?.name ?? "penerima")}</strong><br>${escapeHtml(payment.rejectionReason ?? "Bukti belum sesuai.")}</span></div>` : ""}
    <div class="detail-card" style="margin-top:14px">
      <div class="detail-row"><span>Pengeluaran</span><strong>${escapeHtml(expense?.title ?? "-")}</strong></div>
      <div class="detail-row"><span>Grup</span><strong>${escapeHtml(group?.name ?? "-")}</strong></div>
      <div class="detail-row"><span>Nominal</span><strong>${formatIDR(payment.amount)}</strong></div>
      <div class="detail-row"><span>Penerima</span><strong>${escapeHtml(creditor?.name ?? "-")} · ${escapeHtml(payment.destination.bankName)}</strong></div>
      <div class="detail-row"><span>Dikirim</span><strong>${formatDateID(payment.submittedAt)}</strong></div>
    </div>
    <div class="timeline" style="margin-top:16px">
      <div class="timeline__item is-done"><div class="timeline__rail"><span class="timeline__dot">${iconSvg("check", { size: 14 })}</span><span class="timeline__line"></span></div><div class="timeline__body"><p class="timeline__title">Bukti dikirim</p><p class="timeline__meta">${formatDateID(payment.submittedAt)}</p></div></div>
      <div class="timeline__item ${status === "pending" ? "is-current" : "is-done"}"><div class="timeline__rail"><span class="timeline__dot">${status === "pending" ? iconSvg("clock", { size: 14 }) : iconSvg("check", { size: 14 })}</span><span class="timeline__line"></span></div><div class="timeline__body"><p class="timeline__title">${status === "pending" ? "Menunggu verifikasi" : "Diverifikasi"}</p><p class="timeline__meta">${status === "pending" ? "Penerima sedang memeriksa bukti." : formatDateID(payment.reviewedAt)}</p></div></div>
      <div class="timeline__item ${status === "rejected" ? "is-current" : status === "verified" ? "is-done" : ""}"><div class="timeline__rail"><span class="timeline__dot">${status === "rejected" ? iconSvg("x", { size: 14 }) : iconSvg("check", { size: 14 })}</span></div><div class="timeline__body"><p class="timeline__title">${status === "rejected" ? "Ditolak" : "Disetujui"}</p><p class="timeline__meta">${status === "pending" ? "Belum ada keputusan." : formatDateID(payment.reviewedAt)}</p></div></div>
    </div>
    <div class="stack" style="margin-top:14px">
      ${status === "rejected" ? `<a class="btn btn--primary btn--block" href="upload.html?bill=${bill.id}">Unggah Ulang Bukti</a>` : ""}
      ${status === "verified" || status === "rejected" ? `<a class="btn btn--primary btn--block" href="index.html">Kembali ke Daftar Tagihan</a>` : `<a class="btn btn--secondary btn--block" href="index.html">Kembali ke Daftar Tagihan</a>`}
      <a class="btn btn--outline btn--block" href="../groups/detail.html?id=${group.id}">Buka Grup</a>
    </div>`;
  hydrateIcons(document.getElementById("status-content"));
}

function renderGroupMode() {
  const groupId = query("groupId");
  const detail = db.data.groups.find((row) => row.id === groupId);
  if (!detail) {
    document.getElementById("status-content").innerHTML = `<div class="state state--error"><h1 class="state__title">Grup tidak ditemukan</h1></div>`;
    return;
  }
  const bills = db.data.expense_allocations.filter((bill) => bill.groupId === groupId && bill.payableAmount > 0);
  const total = bills.reduce((sum, bill) => sum + bill.payableAmount, 0);
  const verified = bills.filter((bill) => bill.status === "verified").reduce((sum, bill) => sum + bill.payableAmount, 0);
  const outstanding = total - verified;
  const percent = total ? Math.round((verified / total) * 100) : 0;
  const memberRows = new Map();
  for (const bill of bills) {
    if (!memberRows.has(bill.memberId)) {
      memberRows.set(bill.memberId, { memberId: bill.memberId, amount: 0, statuses: [] });
    }
    const row = memberRows.get(bill.memberId);
    row.amount += bill.payableAmount;
    row.statuses.push(bill.status);
  }
  for (const row of memberRows.values()) {
    row.status = row.statuses.includes("rejected")
      ? "rejected"
      : row.statuses.includes("pending")
        ? "pending"
        : row.statuses.every((status) => status === "verified")
          ? "verified"
          : "unpaid";
  }
  const memberList = [...memberRows.values()];
  const verifiedCount = memberList.filter((row) => row.status === "verified").length;
  const unpaidCount = memberList.filter((row) => row.status !== "verified").length;
  const payments = db.data.payments.filter((payment) => payment.groupId === groupId && payment.status === "verified").sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  document.getElementById("status-content").innerHTML = `
    <section class="payments-summary" style="background:linear-gradient(135deg,#7f67de,#9a83ef)">
      <p class="payments-summary__label">Dana terkumpul</p>
      <p class="payments-summary__amount">${formatIDR(verified)} <span style="font-size:13px;font-weight:400;opacity:.8">/ ${formatIDR(total)}</span></p>
      <div class="progress" style="margin-top:10px"><div class="progress__track" style="background:rgba(255,255,255,.25)"><div class="progress__bar" style="width:${percent}%;background:#7BE2B5"></div></div><div class="progress__meta" style="color:#fff;margin-top:6px"><span>${percent}% terkumpul</span><span>Kurang ${formatIDR(outstanding)}</span></div></div>
    </section>
    <div class="grid-two" style="margin-top:12px">
      <div class="card" style="padding:14px"><p class="card__meta"><span class="status-dot status-dot--green"></span>Sudah bayar</p><p class="card__amount">${verifiedCount} orang</p></div>
      <div class="card" style="padding:14px"><p class="card__meta"><span class="status-dot status-dot--orange"></span>Belum bayar</p><p class="card__amount">${unpaidCount} orang</p></div>
    </div>
    <div class="section-head" style="margin-top:20px"><h2>Status anggota</h2><button class="link" type="button" data-remind-all>Ingatkan semua</button></div>
    <div class="detail-card">
      ${memberList.map((bill) => {
        const member = db.data.members.find((row) => row.id === bill.memberId);
        const user = db.data.users.find((row) => row.id === member?.userId);
        const memberBills = bills.filter((row) => row.memberId === bill.memberId);
        const lastUpdate = memberBills.map((row) => row.updatedAt).filter(Boolean).sort().pop();
        const meta = bill.status === "verified"
          ? `Dibayar ${formatDateID(lastUpdate)}`
          : bill.status === "pending"
            ? "Menunggu verifikasi"
            : bill.status === "rejected"
              ? "Bukti ditolak"
              : "Belum bayar";
        const canRemind = (bill.status === "rejected" || bill.status === "unpaid") && user?.id !== viewer.id;
        const badge = bill.status === "verified"
          ? '<span class="badge badge--paid">Sudah bayar</span>'
          : bill.status === "pending"
            ? '<span class="badge badge--pending">Menunggu</span>'
            : canRemind
              ? `<button class="badge badge--${bill.status === "rejected" ? "rejected" : "pending"} badge--button" type="button" data-remind-member="${bill.memberId}">Ingatkan</button>`
              : `<span class="badge badge--${bill.status === "rejected" ? "rejected" : "unpaid"}">${bill.status === "rejected" ? "Ditolak" : "Belum bayar"}</span>`;
        return `<div class="status-member">${avatarHtml(user?.name ?? "?", { size: "md", user })}<span class="status-member__body"><span class="status-member__name">${escapeHtml(user?.name ?? "Anggota")}${user?.id === viewer.id ? " (Kamu)" : ""}</span><span class="status-member__meta">${escapeHtml(meta)}</span></span><span class="status-member__side"><span class="status-member__amount">${formatIDR(bill.amount)}</span>${badge}</span></div>`;
      }).join("") || '<p class="card__meta">Belum ada tagihan.</p>'}
    </div>
    <div class="section-head" style="margin-top:20px"><h2>Riwayat transaksi</h2></div>
    <div class="detail-card">
      ${payments.map((payment) => {
        const user = db.data.users.find((row) => row.id === payment.fromUserId);
        return `<div class="list-item"><span class="history-row__icon">${iconSvg("check", { size: 16 })}</span><span class="list-item__body"><span class="list-item__title">${escapeHtml(user?.name ?? "Anggota")} membayar ${formatIDR(payment.amount)}</span><span class="list-item__meta">${formatDateID(payment.createdAt)}</span></span></div>`;
      }).join("") || '<p class="card__meta">Belum ada pembayaran terverifikasi.</p>'}
    </div>`;
  hydrateIcons(document.getElementById("status-content"));

  const remind = (memberId = null) => {
    const targets = memberList
      .filter((row) => row.status === "unpaid" || row.status === "rejected")
      .filter((row) => !memberId || row.memberId === memberId)
      .map((row) => row.memberId);
    if (!targets.length) {
      showToast("Semua tagihan anggota sudah lunas.", { type: "info" });
      return;
    }
    suppressLocalRefresh = true;
    try {
      const result = sendPaymentReminders(db, {
        groupId,
        actorUserId: viewer.id,
        memberIds: memberId ? targets : null,
      });
      if (result.created.length) {
        showToast("Berhasil mengingatkan anggota untuk menyelesaikan pembayaran.", { type: "success" });
      } else if (!result.eligible) {
        showToast("Tidak ada anggota lain yang perlu diingatkan.", { type: "info" });
      } else {
        showToast("Pengingat baru saja dikirim. Coba lagi beberapa menit lagi.", { type: "info" });
      }
    } catch (error) {
      showToast(error.message ?? "Gagal mengirim pengingat.", { type: "danger" });
    } finally {
      setTimeout(() => { suppressLocalRefresh = false; }, 0);
    }
  };

  document.querySelector("[data-remind-all]")?.addEventListener("click", () => remind());
  document.querySelectorAll("[data-remind-member]").forEach((button) => {
    button.addEventListener("click", () => remind(button.dataset.remindMember));
  });
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  const groupId = query("groupId");
  const back = groupId ? `../groups/detail.html?id=${groupId}` : "index.html";
  mountTopbar({ title: "Status Pembayaran", backHref: back });
  const load = () => {
    if (groupId) renderGroupMode();
    else renderBillMode();
  };
  load();
  onDataChange((detail) => {
    if (detail.source === "local" && suppressLocalRefresh) return;
    load();
  });
}

boot();
