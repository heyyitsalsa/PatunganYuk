import "../../js/app.js";
import { getDb, onDataChange, requireViewer, safeStorage } from "../core/app-data.js";
import { mountBottomNav, mountTopbar } from "../components/shell.js";
import { confirmDialog } from "../components/modal.js";
import { getCurrentUser, signOut } from "../services/auth-service.js";
import { userBills, userGroups } from "../services/selectors.js";
import { unreadNotifications } from "../services/selectors.js";
import { hydrateIcons } from "../components/icons.js";
import { avatarInnerHtml, avatarSrc } from "../utils/dom.js";

let db;
let viewer;

async function renderAvatar(user) {
  const host = document.getElementById("profile-avatar");
  host.style.setProperty("--avatar-bg", "#F0ECFF");
  host.style.setProperty("--avatar-fg", user.avatarColor || "#6850C5");
  host.dataset.avatarUser = user.id;
  const url = avatarSrc(user);
  if (url) {
    host.innerHTML = `<img src="${url}" alt="Foto profil ${user.name}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
    return;
  }
  host.innerHTML = avatarInnerHtml(user.name, { user });
  host.style.display = "grid";
  host.style.placeItems = "center";
  host.style.fontSize = "26px";
  host.style.fontWeight = "700";
}

function renderProfile() {
  const user = viewer;
  document.getElementById("profile-name").textContent = user.name;
  document.getElementById("profile-email").textContent = user.email;
  const joined = new Date(user.createdAt);
  document.getElementById("profile-joined").textContent = `Bergabung sejak ${new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(joined)}`;
  renderAvatar(user);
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
}

async function boot() {
  db = await getDb();
  viewer = requireViewer(db, location.pathname + location.search);
  if (!viewer) return;
  mountTopbar({ title: "Profil", back: false });
  mountBottomNav({ active: "profile", base: ".." });
  hydrateIcons(document);
  renderProfile();
  onDataChange(() => {
    const latest = getCurrentUser(db, { storage: safeStorage() });
    if (!latest?.user) return;
    viewer = latest.user;
    renderProfile();
  });

  document.getElementById("profile-logout").addEventListener("click", async () => {
    const confirmed = await confirmDialog({
      title: "Keluar dari akun?",
      message: "Data tetap tersimpan di perangkat ini. Kamu bisa masuk lagi kapan saja.",
      confirmLabel: "Keluar",
      danger: true,
    });
    if (!confirmed) return;
    signOut({ storage: localStorage });
    location.href = "../../index.html";
  });
}

boot();
