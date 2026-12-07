import { hydrateIcons } from "./icons.js";
import { goBack } from "../core/navigation.js";

const ITEMS = [
  { key: "home", label: "Beranda", icon: "home" },
  { key: "groups", label: "Grup", icon: "users" },
  { key: "add", label: "Tambah", icon: "plus", fab: true },
  { key: "history", label: "Riwayat", icon: "history" },
  { key: "profile", label: "Profil", icon: "user" },
];

export function routeFor(key, base = "..") {
  const routes = {
    home: `${base}/home/index.html`,
    groups: `${base}/groups/index.html`,
    add: `${base}/expenses/add.html`,
    history: `${base}/payments/history.html`,
    profile: `${base}/profile/index.html`,
  };
  return routes[key] ?? "#";
}

export function bottomNavHtml({ active = "home", base = ".." } = {}) {
  return `
    <nav class="bottom-nav" aria-label="Navigasi utama">
      ${ITEMS.map((item) => {
        if (item.fab) {
          return `<div class="bottom-nav__fab-wrap"><a class="bottom-nav__fab" href="${routeFor("add", base)}" data-nav-key="${item.key}" aria-label="${item.label}"><span data-icon="${item.icon}" data-icon-size="26"></span></a></div>`;
        }
        return `<a class="bottom-nav__item" href="${routeFor(item.key, base)}" data-nav-key="${item.key}" ${active === item.key ? 'aria-current="page"' : ""}><span data-icon="${item.icon}" data-icon-size="22"></span><span>${item.label}</span></a>`;
      }).join("")}
    </nav>
  `;
}

export function mountBottomNav(options = {}) {
  const host = document.querySelector("[data-shell-nav]");
  if (!host) return null;
  host.innerHTML = bottomNavHtml(options);
  hydrateIcons(host);
  return host;
}

export function topbarHtml({ title, backHref = "", action = "", back = true } = {}) {
  return `
    <header class="topbar">
      ${!back
        ? "<span></span>"
        : `<button class="btn btn--icon" type="button" data-back data-fallback="${String(backHref).replaceAll("&", "&amp;").replaceAll('"', "&quot;")}" aria-label="Kembali"><span data-icon="arrow-left" data-icon-size="18"></span></button>`}
      <p class="topbar__title">${title ?? ""}</p>
      <div class="topbar__action">${action}</div>
    </header>
  `;
}

export function mountTopbar({ title, backHref = "", action = "", back = true } = {}) {
  const host = document.querySelector("[data-topbar]");
  if (!host) return null;
  host.innerHTML = topbarHtml({ title, backHref, action, back });
  hydrateIcons(host);
  host.querySelector("[data-back]")?.addEventListener("click", (event) => {
    goBack(event.currentTarget.dataset.fallback || "");
  });
  return host;
}
