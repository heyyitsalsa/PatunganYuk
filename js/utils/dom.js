/** PatunganYuk — small DOM helpers (no framework). */
import { getCachedAvatar } from "../core/avatar-cache.js";

export const qs = (selector, root = document) => root.querySelector(selector);
export const qsa = (selector, root = document) => Array.from(root.querySelectorAll(selector));

export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else if (key === "html") node.innerHTML = value;
    else if (key.startsWith("on") && typeof value === "function") {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (key === "dataset") {
      Object.assign(node.dataset, value);
    } else {
      node.setAttribute(key, value === true ? "" : String(value));
    }
  }
  for (const child of Array.isArray(children) ? children : [children]) {
    if (child === null || child === undefined) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

export function on(target, event, selectorOrHandler, handler) {
  if (typeof selectorOrHandler === "function") {
    target.addEventListener(event, selectorOrHandler);
    return () => target.removeEventListener(event, selectorOrHandler);
  }
  const listener = (eventObject) => {
    const match = eventObject.target.closest(selectorOrHandler);
    if (match && target.contains(match)) handler(eventObject, match);
  };
  target.addEventListener(event, listener);
  return () => target.removeEventListener(event, listener);
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function debounce(fn, wait = 250) {
  let timer = null;
  const debounced = (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
  debounced.cancel = () => clearTimeout(timer);
  return debounced;
}

export function initials(name = "") {
  return String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "?";
}

const AVATAR_PALETTE = [
  ["#E5F5EC", "#087C4C"],
  ["#F0ECFF", "#6850C5"],
  ["#FFF1DD", "#A86210"],
  ["#D7EAFF", "#397ABF"],
  ["#FFE4EC", "#B24F70"],
  ["#EDE7FF", "#46296F"],
];

export function avatarColors(seed = "") {
  const text = String(seed);
  let hash = 0;
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 31 + text.charCodeAt(index)) >>> 0;
  }
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
}

export function avatarSrc(user, { userId = "", avatarUrl = "" } = {}) {
  const id = user?.id || userId;
  return avatarUrl || user?.avatarDataUrl || (id ? getCachedAvatar(id) : null) || null;
}

export function avatarInnerHtml(name, { user = null, userId = "", avatarUrl = "" } = {}) {
  const src = avatarSrc(user, { userId, avatarUrl });
  if (src) {
    return `<img src="${escapeHtml(src)}" alt="" loading="lazy" decoding="async">`;
  }
  return escapeHtml(initials(name));
}

export function avatarHtml(name, { size = "md", className = "", user = null, userId = "", avatarUrl = "" } = {}) {
  const [bg, fg] = avatarColors(name);
  const id = user?.id || userId;
  const src = avatarSrc(user, { userId, avatarUrl });
  return `<span class="avatar avatar--${size} ${src ? "avatar--has-image" : ""} ${className}" ${id ? `data-avatar-user="${escapeHtml(id)}"` : ""} style="--avatar-bg:${bg};--avatar-fg:${fg}" aria-hidden="true">${avatarInnerHtml(name, { user, userId, avatarUrl })}</span>`;
}

export function setAvatarElement(element, name, { size = "md", className = "", user = null, userId = "", avatarUrl = "" } = {}) {
  if (!element) return;
  const [bg, fg] = avatarColors(name);
  const id = user?.id || userId;
  const src = avatarSrc(user, { userId, avatarUrl });
  element.className = `avatar avatar--${size} ${src ? "avatar--has-image" : ""} ${className}`.trim();
  element.style.setProperty("--avatar-bg", bg);
  element.style.setProperty("--avatar-fg", fg);
  if (id) element.dataset.avatarUser = id;
  else delete element.dataset.avatarUser;
  element.innerHTML = avatarInnerHtml(name, { user, userId, avatarUrl });
  element.setAttribute("aria-hidden", "true");
}

export function applyAvatarUrl(userId, url, root = document) {
  if (!userId || !url) return;
  root.querySelectorAll(`[data-avatar-user="${CSS.escape(userId)}"]`).forEach((element) => {
    element.classList.add("avatar--has-image");
    element.innerHTML = `<img src="${escapeHtml(url)}" alt="" loading="lazy" decoding="async">`;
  });
}

export function refreshAvatarElements(root = document, users = []) {
  const byId = new Map(users.map((user) => [user.id, user]));
  root.querySelectorAll("[data-avatar-user]").forEach((element) => {
    const user = byId.get(element.dataset.avatarUser);
    const src = avatarSrc(user, { userId: element.dataset.avatarUser });
    if (!src) return;
    element.classList.add("avatar--has-image");
    element.innerHTML = `<img src="${escapeHtml(src)}" alt="" loading="lazy" decoding="async">`;
  });
}

export function lockBody(locked = true) {
  document.body.classList.toggle("is-locked", locked);
}

export function focusableWithin(root) {
  return qsa(
    'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
    root,
  ).filter((node) => node.offsetParent !== null || node === document.activeElement);
}
