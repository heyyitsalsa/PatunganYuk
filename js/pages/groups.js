import "../../js/app.js";
import { getDb, onDataChange, query, requireViewer } from "../core/app-data.js";
import { userGroups, activeExpenses } from "../services/selectors.js";
import { mountBottomNav, mountTopbar } from "../components/shell.js";
import { hydrateIcons, iconSvg } from "../components/icons.js";
import { escapeHtml, debounce } from "../utils/dom.js";
import { groupAvatarClass, groupAvatarContent } from "../core/group-avatar.js";
import { formatIDR } from "../utils/money.js";

let db;
let viewer;
let status = query("status", "active");
if (!["active", "completed"].includes(status)) status = "active";
let search = "";

function renderCounts() {
  const active = userGroups(db.data, viewer.id, "active").length;
  const completed = userGroups(db.data, viewer.id, "completed").length;
  document.getElementById("count-active").textContent = String(active);
  document.getElementById("count-completed").textContent = String(completed);
}

function render() {
  const host = document.getElementById("group-list");
  const empty = document.getElementById("groups-empty");
  const emptyText = document.getElementById("groups-empty-text");
  const groups = userGroups(db.data, viewer.id, status).filter((group) => {
    if (!search) return true;
    return `${group.name} ${group.description ?? ""}`.toLowerCase().includes(search);
  });

  document.querySelectorAll("[data-status]").forEach((tab) => {
    tab.setAttribute("aria-selected", String(tab.dataset.status === status));
  });

  if (!groups.length) {
    host.innerHTML = "";
    empty.hidden = false;
    emptyText.textContent = search
      ? `Tidak ada grup yang cocok dengan “${search}”.`
      : status === "active"
        ? "Buat grup pertamamu untuk mulai berbagi pengeluaran."
        : "Belum ada grup yang selesai.";
    hydrateIcons(empty);
    return;
  }

  empty.hidden = true;
  host.innerHTML = groups
    .map((group) => {
      const count = activeExpenses(db.data, group.id).length;
      return `
        <button class="group-card" type="button" data-group-id="${group.id}" aria-label="Buka grup ${escapeHtml(group.name)}">
          <span class="group-card__icon ${groupAvatarClass(group)}" data-group-avatar="${escapeHtml(group.id)}" style="--group-color:${group.color}">${groupAvatarContent(group, { iconSize: 26 })}</span>
          <span class="group-card__body">
            <span class="group-card__name">${escapeHtml(group.name)}</span>
            <span class="group-card__meta">${group.memberCount} anggota · ${count} pengeluaran</span>
            <span class="group-card__progress" aria-hidden="true"><span style="width:${Math.min(100, group.progress.percent)}%"></span></span>
          </span>
          <span class="group-card__side">
            <span class="group-card__amount">${formatIDR(group.total)}</span>
            <span class="group-card__percent">${group.progress.percent}% lunas</span>
          </span>
        </button>`;
    })
    .join("");
  hydrateIcons(host);
}

function wire() {
  document.querySelectorAll("[data-status]").forEach((tab) => {
    tab.addEventListener("click", () => {
      status = tab.dataset.status;
      render();
    });
  });

  const onSearch = debounce((value) => {
    search = value.trim().toLowerCase();
    render();
  }, 180);
  document.getElementById("group-search").addEventListener("input", (event) => onSearch(event.target.value));

  document.getElementById("group-list").addEventListener("click", (event) => {
    const card = event.target.closest("[data-group-id]");
    if (card) location.href = `detail.html?id=${encodeURIComponent(card.dataset.groupId)}`;
  });
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  mountTopbar({ title: "Grup Patungan", back: false });
  mountBottomNav({ active: "groups", base: ".." });
  renderCounts();
  wire();
  render();
  onDataChange(() => {
    renderCounts();
    render();
  });
}

boot();
