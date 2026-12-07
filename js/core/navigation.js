/**
 * Context-aware back navigation for the multi-page app.
 *
 * The browser history alone cannot express logical parents when the user walks
 * forward and backward through the same page (e.g. Home → Add → Manual → Add).
 * We keep a small per-tab route stack in sessionStorage and reconcile it with
 * browser back/forward loads. Back always prefers the previous logical route,
 * then an explicit fallback supplied by the page.
 */

const STACK_KEY = "pyuk.nav.stack.v1";
const BACK_MARKER = "pyuk.nav.back.v1";
const IGNORED_PREFIXES = ["/pages/auth/", "/pages/dev/"];

function currentUrl() {
  return `${location.pathname}${location.search}${location.hash}`;
}

function readStack() {
  try {
    const raw = sessionStorage.getItem(STACK_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string" && item.startsWith("/")) : [];
  } catch {
    return [];
  }
}

function writeStack(stack) {
  try {
    sessionStorage.setItem(STACK_KEY, JSON.stringify(stack.slice(-40)));
  } catch {
    // Navigation still works without persistence.
  }
}

function isIgnored(url) {
  return IGNORED_PREFIXES.some((prefix) => url.startsWith(prefix));
}

function normalizePath(url) {
  try {
    const parsed = new URL(url, location.origin);
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return url;
  }
}

/** Record the current logical route. Safe to call on every page boot. */
export function initNavigation() {
  const current = normalizePath(currentUrl());
  if (isIgnored(current)) return current;
  const stack = readStack();
  const backLoad = (() => {
    try {
      return sessionStorage.getItem(BACK_MARKER) === "1";
    } catch {
      return false;
    }
  })();
  try {
    sessionStorage.removeItem(BACK_MARKER);
  } catch {
    // optional
  }

  const existingIndex = stack.lastIndexOf(current);
  if (backLoad) {
    if (existingIndex >= 0) writeStack(stack.slice(0, existingIndex + 1));
    else writeStack([...stack, current]);
    return current;
  }

  if (existingIndex === stack.length - 1) return current; // refresh
  if (existingIndex >= 0) {
    // Browser back/forward landed on an earlier route: truncate forward items.
    writeStack(stack.slice(0, existingIndex + 1));
    return current;
  }

  writeStack([...stack, current]);
  return current;
}

export function resetNavigation() {
  try {
    sessionStorage.removeItem(STACK_KEY);
    sessionStorage.removeItem(BACK_MARKER);
  } catch {
    // optional
  }
}

function fallbackFor(url) {
  const parsed = new URL(url, location.origin);
  const path = parsed.pathname;
  const params = parsed.searchParams;
  const groupId = params.get("groupId");
  const bill = params.get("bill");
  const expenseId = params.get("expenseId");

  if (path === "/pages/expenses/add.html") return "../home/index.html";
  if (path === "/pages/expenses/manual.html" || path === "/pages/expenses/ocr-capture.html") {
    return groupId ? `../groups/detail.html?id=${groupId}` : "add.html";
  }
  if (path === "/pages/expenses/ocr-review.html") return "ocr-capture.html";
  if (path === "/pages/expenses/select-group.html") return "../home/index.html";
  if (path === "/pages/expenses/detail.html" || path === "/pages/split-bill/setup.html") {
    return groupId ? `../groups/detail.html?id=${groupId}` : "../groups/index.html";
  }
  if (path === "/pages/split-bill/payer.html") {
    return expenseId ? `setup.html?expenseId=${expenseId}` : "setup.html";
  }
  if (path === "/pages/groups/detail.html" || path === "/pages/groups/complete.html") {
    return "index.html";
  }
  if (path.startsWith("/pages/payments/")) {
    if (path.endsWith("/transfer.html")) return `index.html${groupId ? `?groupId=${groupId}` : ""}`;
    if (path.endsWith("/upload.html") && bill) return `transfer.html?bill=${bill}`;
    if (path.endsWith("/verify.html")) return "index.html";
    if (path.endsWith("/history.html")) return "../home/index.html";
    return "index.html";
  }
  if (path.startsWith("/pages/profile/")) return "index.html";
  if (path.startsWith("/pages/groups/")) return "index.html";
  if (path.startsWith("/pages/notifications/")) return "../home/index.html";
  if (path.startsWith("/pages/")) return "../home/index.html";
  return "/index.html";
}

/**
 * Go to the previous logical route. `fallback` should be a page-specific
 * destination used when no in-app history exists (deep link, direct load).
 */
export function goBack(fallback = "") {
  const current = normalizePath(currentUrl());
  const stack = readStack();
  if (stack.length && stack[stack.length - 1] === current) stack.pop();
  const target = stack[stack.length - 1];
  const destination = target && target !== current ? target : (fallback || fallbackFor(current));
  const referrer = document.referrer ? normalizePath(document.referrer) : "";
  try {
    sessionStorage.setItem(BACK_MARKER, "1");
  } catch {
    // optional
  }
  if (target && target !== current && referrer === target) {
    history.back();
    return;
  }
  // Direct load / no matching browser entry: replace instead of adding a loop entry.
  location.replace(destination);
}

export function currentRouteStack() {
  return readStack();
}
