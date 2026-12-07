import "../../js/app.js";
import { getDb, query, requireViewer } from "../core/app-data.js";
import { mountTopbar } from "../components/shell.js";
import { hydrateIcons } from "../components/icons.js";
import { escapeHtml } from "../utils/dom.js";
import { formatIDR } from "../utils/money.js";
import { formatDateID } from "../utils/date.js";

async function boot() {
  const db = await getDb();
  const viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  const payment = db.find("payments", query("payment"));
  if (!payment) {
    location.replace("index.html");
    return;
  }
  if (payment.status !== "pending") {
    location.replace(`status.html?payment=${payment.id}&bill=${payment.allocationIds?.[0] ?? ""}`);
    return;
  }
  const expense = db.find("expenses", payment.expenseId);
  const group = db.find("groups", payment.groupId);
  const creditor = db.data.users.find((user) => user.id === payment.toUserId);
  mountTopbar({ title: "Konfirmasi Terkirim", backHref: "index.html" });
  hydrateIcons(document);
  document.getElementById("confirm-title").textContent = `Tinggal tunggu ${creditor?.name?.split(/\s+/)[0] ?? "penerima"}`;
  document.getElementById("confirm-details").innerHTML = `
    <div class="detail-row"><span>Pengeluaran</span><strong>${escapeHtml(expense?.title ?? "-")}</strong></div>
    <div class="detail-row"><span>Grup</span><strong>${escapeHtml(group?.name ?? "-")}</strong></div>
    <div class="detail-row"><span>Nominal</span><strong>${formatIDR(payment.amount)}</strong></div>
    <div class="detail-row"><span>Penerima</span><strong>${escapeHtml(creditor?.name ?? "-")} · ${escapeHtml(payment.destination.bankName)}</strong></div>
    <div class="detail-row"><span>Dikirim</span><strong>${formatDateID(payment.submittedAt)}</strong></div>`;
  document.getElementById("view-proof").href = `status.html?payment=${payment.id}`;
}

boot();
