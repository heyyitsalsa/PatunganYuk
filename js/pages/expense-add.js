import "../../js/app.js";
import { getDb, query, requireViewer } from "../core/app-data.js";
import { mountTopbar } from "../components/shell.js";
import { memberByUser } from "../services/selectors.js";
import { hydrateIcons, iconSvg } from "../components/icons.js";

let db;
let viewer;

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  mountTopbar({ title: "Tambah Pengeluaran" });
  hydrateIcons(document);

  const groupId = query("groupId");
  const group = groupId
    ? db.data.groups.find((row) => row.id === groupId && memberByUser(db.data, groupId, viewer.id))
    : null;
  if (groupId && !group) {
    document.getElementById("choice-area").innerHTML = `<div class="state state--empty">
      <div class="state__icon">${iconSvg("users", { size: 32 })}</div>
      <h2 class="state__title">Grup tidak ditemukan</h2>
      <p class="state__text">Pilih grup lain untuk menambahkan pengeluaran.</p>
      <div class="state__actions"><a class="btn btn--primary btn--block" href="select-group.html">Pilih grup</a></div>
    </div>`;
    document.getElementById("group-pill").hidden = true;
    hydrateIcons(document);
    return;
  }

  if (group) {
    document.getElementById("group-pill").textContent = group.name;
  } else {
    document.getElementById("group-pill").hidden = true;
  }
  document.getElementById("ocr-choice").href = group
    ? `ocr-capture.html?groupId=${group.id}`
    : "ocr-capture.html";
  document.getElementById("manual-choice").href = group
    ? `manual.html?groupId=${group.id}`
    : "manual.html";
}

boot();
