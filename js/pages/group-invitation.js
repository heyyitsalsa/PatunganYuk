import "../../js/app.js";
import { getDb, query, requireViewer } from "../core/app-data.js";
import { showToast } from "../components/toast.js";
import { hydrateIcons } from "../components/icons.js";

let db;
let viewer;

function inviteCode(group) {
  if (group.inviteCode) return group.inviteCode;
  return group.id.replace(/[^a-z0-9]/gi, "").slice(-8).toUpperCase().replace(/(.{4})(.{4})/, "$1-$2");
}

function copyLink(link) {
  navigator.clipboard?.writeText(link)
    .then(() => showToast("Tautan undangan disalin.", { type: "success" }))
    .catch(() => showToast("Salin manual: " + link, { type: "info", duration: 6000 }));
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  const group = db.data.groups.find((row) => row.id === query("id"));
  if (!group) {
    showToast("Grup tidak ditemukan.", { type: "danger" });
    location.replace("index.html");
    return;
  }
  hydrateIcons(document);
  const code = inviteCode(group);
  const link = `https://patunganyuk.id/g/${code}`;
  document.getElementById("invite-group-name").textContent = group.name;
  document.getElementById("invite-link").textContent = `patunganyuk.id/g/${code}`;
  document.getElementById("open-group").href = `detail.html?id=${group.id}`;
  document.getElementById("copy-link").addEventListener("click", () => copyLink(link));
  document.getElementById("copy-link-2").addEventListener("click", () => copyLink(link));
  document.getElementById("share-link").addEventListener("click", async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: `Gabung ke ${group.name}`, text: `Yuk gabung ke grup ${group.name} di PatunganYuk.`, url: link });
        return;
      } catch {
        // user cancelled; fall through to copy
      }
    }
    copyLink(link);
  });
}

boot();
