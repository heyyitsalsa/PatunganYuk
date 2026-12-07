import "../../js/app.js";
import { getDb, requireViewer } from "../core/app-data.js";
import { mountBottomNav, mountTopbar } from "../components/shell.js";
import { confirmDialog } from "../components/modal.js";
import { signOut } from "../services/auth-service.js";
import { userBills, userGroups } from "../services/selectors.js";
import { unreadNotifications } from "../services/selectors.js";
import { hydrateIcons } from "../components/icons.js";
import { initials } from "../utils/dom.js";
import { getMediaUrl } from "../core/media.js";

let db;
let viewer;

async function renderAvatar(user) {
  const host = document.getElementById("profile-avatar");
  host.style.setProperty("--avatar-bg", "#F0ECFF");
  host.style.setProperty("--avatar-fg", user.avatarColor || "#6850C5");
  if (user.avatarMediaId) {
    try {
      const url = await getMediaUrl(user.avatarMediaId);
      if (url) {
        host.innerHTML = `<img src="${url}" alt="Foto profil ${user.name}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
        return;
      }
    } catch {
      // fallback to initials
    }
  }
  host.textContent = initials(user.name);
  host.style.display = "grid";
  host.style.placeItems = "center";
  host.style.fontSize = "26px";
  host.style.fontWeight = "700";
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  mountTopbar({ title: "Profil", backHref: "../home/index.html" });
  mountBottomNav({ active: "profile", base: ".." });
  hydrateIcons(document);

  document.getElementById("profile-name").textContent = viewer.name;
  document.getElementById("profile-email").textContent = viewer.email;
  const joined = new Date(viewer.createdAt);
  document.getElementById("profile-joined").textContent = `Bergabung sejak ${new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(joined)}`;
  await renderAvatar(viewer);

  const groups = userGroups(db.data, viewer.id);
  const groupIds = new Set(db.data.members.filter((member) => member.userId === viewer.id).map((member) => member.groupId));
  const transactions = db.data.expenses.filter((expense) => groupIds.has(expense.groupId) && expense.splitStatus === "final" && !expense.deletedAt).length;
  const activeBills = userBills(db.data, viewer.id).length;
  document.getElementById("stat-groups").textContent = String(groups.length);
  document.getElementById("stat-transactions").textContent = String(transactions);
  document.getElementById("stat-bills").textContent = String(activeBills);

  const unread = unreadNotifications(db.data, viewer.id).length;
  const badge = document.getElementById("profile-unread");
  badge.hidden = unread === 0;
  badge.textContent = unread > 9 ? "9+" : String(unread);

  document.getElementById("profile-logout").addEventListener("click", async () => {
    const confirmed = await confirmDialog({
      title: "Keluar dari akun?",
      message: "Data tetap tersimpan di perangkat ini. Kamu bisa masuk lagi dengan akun demo kapan saja.",
      confirmLabel: "Keluar",
      danger: true,
    });
    if (!confirmed) return;
    signOut({ storage: localStorage });
    location.href = "../../index.html";
  });
}

boot();
