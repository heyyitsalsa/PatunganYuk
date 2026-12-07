import "../../js/app.js";
import { getDb, onDataChange, query, requireViewer } from "../core/app-data.js";
import { mountTopbar } from "../components/shell.js";
import { confirmDialog } from "../components/modal.js";
import { showToast } from "../components/toast.js";
import { hydrateIcons, iconSvg } from "../components/icons.js";
import { avatarHtml, escapeHtml } from "../utils/dom.js";
import { formatIDR } from "../utils/money.js";
import { createId } from "../utils/id.js";
import { renderGroupAvatarElement } from "../core/group-avatar.js";
import { groupCompletionChecklist, groupDetail, groupTotal, groupBills } from "../services/selectors.js";

let db;
let viewer;
let group;
let detail;
let outstanding = 0;

function render() {
  const total = groupTotal(db.data, group.id);
  const bills = groupBills(db.data, group.id);
  const verified = bills.filter((bill) => bill.status === "verified").reduce((sum, bill) => sum + bill.payableAmount, 0);
  outstanding = Math.max(0, bills.reduce((sum, bill) => sum + bill.payableAmount, 0) - verified);
  document.getElementById("complete-name").textContent = group.name;
  renderGroupAvatarElement(document.getElementById("complete-icon"), group, { iconSize: 24 });
  document.getElementById("complete-total").textContent = formatIDR(total);
  document.getElementById("complete-paid").textContent = formatIDR(verified);
  document.getElementById("complete-outstanding").textContent = formatIDR(outstanding);
  document.getElementById("complete-warning").hidden = outstanding === 0;

  document.getElementById("contribution-list").innerHTML = detail.members.map((member) => {
    const memberBills = bills.filter((bill) => bill.memberId === member.id);
    const amount = memberBills.reduce((sum, bill) => sum + bill.payableAmount, 0);
    const settled = memberBills.every((bill) => bill.status === "verified") || memberBills.length === 0;
    return `<div class="split-member-row">
      ${avatarHtml(member.user?.name ?? "?", { size: "md", user: member.user })}
      <span class="split-member-row__body"><span class="split-member-row__name">${escapeHtml(member.user?.name ?? "Anggota")}</span><span class="split-member-row__meta">${settled ? "Kewajiban selesai" : "Belum lunas"}</span></span>
      <span class="split-member-row__amount">${formatIDR(amount)}</span>
    </div>`;
  }).join("");

  const checklist = groupCompletionChecklist(db.data, group.id);
  const button = document.getElementById("complete-submit");
  button.disabled = outstanding > 0 || !checklist.ok || group.status === "completed";
  button.textContent = group.status === "completed" ? "Grup sudah selesai" : "Selesaikan Grup";
  hydrateIcons(document);
}

async function complete() {
  if (!detail || detail.viewerRole !== "owner") {
    showToast("Hanya pemilik grup yang dapat menyelesaikan grup.", { type: "warning" });
    return;
  }
  const checklist = groupCompletionChecklist(db.data, group.id);
  if (!checklist.ok || outstanding > 0) {
    showToast("Semua kewajiban pembayaran harus lunas sebelum grup diselesaikan.", { type: "warning" });
    return;
  }
  const confirmed = await confirmDialog({
    title: "Selesaikan grup?",
    message: "Grup akan dipindahkan ke daftar selesai dan tidak bisa menerima transaksi baru.",
    confirmLabel: "Selesaikan grup",
  });
  if (!confirmed) return;
  const now = new Date().toISOString();
  db.transaction((data) => {
    const row = data.groups.find((item) => item.id === group.id);
    row.status = "completed";
    row.completedAt = now;
    row.updatedAt = now;
    data.activities.push({
      id: createId("act"),
      groupId: group.id,
      actorUserId: viewer.id,
      type: "group_completed",
      entityType: "group",
      entityId: group.id,
      summaryKey: "activity_group_completed",
      params: { name: group.name },
      createdAt: now,
    });
    for (const member of data.members.filter((item) => item.groupId === group.id && item.status === "active")) {
      data.notifications.push({
        id: createId("ntf"),
        userId: member.userId,
        type: "group_completed",
        titleKey: "group_completed",
        bodyKey: "group_completed_body",
        params: {},
        title: "Grup selesai",
        body: `${group.name} sudah lunas dan ditutup.`,
        link: { page: "groups/detail", id: group.id },
        groupId: group.id,
        entityId: group.id,
        isRead: false,
        actorUserId: viewer.id,
        createdAt: now,
      });
    }
  });
  showToast("Grup berhasil diselesaikan.", { type: "success" });
  setTimeout(() => location.href = `detail.html?id=${group.id}`, 450);
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  group = db.find("groups", query("id"));
  detail = group ? groupDetail(db.data, group.id, viewer.id) : null;
  if (!group || !detail) {
    location.replace("index.html");
    return;
  }
  if (detail.viewerRole !== "owner") {
    showToast("Hanya owner yang dapat menyelesaikan grup.", { type: "warning" });
    location.replace(`detail.html?id=${group.id}`);
    return;
  }
  mountTopbar({ title: "Selesaikan Group", backHref: `detail.html?id=${group.id}` });
  render();
  onDataChange(() => {
    const refreshed = groupDetail(db.data, group.id, viewer.id);
    if (!refreshed) return;
    detail = refreshed;
    render();
  });
  document.getElementById("complete-submit").addEventListener("click", complete);
}

boot();
