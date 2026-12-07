import { chromium } from "playwright-core";

const base = process.env.BASE_URL ?? "http://127.0.0.1:5173";
const chrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const widths = [320, 360, 375, 390, 414, 440, 768, 1024, 1440, 1920];

const publicRoutes = [
  ["landing", "/index.html"],
  ["sign-in", "/pages/auth/sign-in.html"],
  ["sign-up", "/pages/auth/sign-up.html"],
  ["forgot-password", "/pages/auth/forgot-password.html"],
  ["check-email", "/pages/auth/check-email.html"],
  ["reset-password", "/pages/auth/reset-password.html"],
];

const appRoutes = [
  ["home", "/pages/home/index.html"],
  ["groups", "/pages/groups/index.html"],
  ["groups-create", "/pages/groups/create.html"],
  ["groups-detail", "/pages/groups/detail.html?id=grp_kantor"],
  ["groups-invitation", "/pages/groups/invitation.html?id=grp_kantor"],
  ["groups-invitations", "/pages/groups/invitations.html"],
  ["groups-complete", "/pages/groups/complete.html?id=grp_kantor"],
  ["expense-select-group", "/pages/expenses/select-group.html"],
  ["expense-add", "/pages/expenses/add.html?groupId=grp_kantor"],
  ["expense-add-nogroup", "/pages/expenses/add.html"],
  ["expense-manual", "/pages/expenses/manual.html?groupId=grp_kantor"],
  ["expense-manual-nogroup", "/pages/expenses/manual.html"],
  ["expense-ocr", "/pages/expenses/ocr-capture.html?groupId=grp_kantor"],
  ["expense-ocr-review", "/pages/expenses/ocr-review.html?id=exp_draft"],
  ["expense-detail", "/pages/expenses/detail.html?id=exp_makan_malam"],
  ["split-equal", "/pages/split-bill/setup.html?expenseId=exp_draft"],
  ["split-payer", "/pages/split-bill/payer.html?expenseId=exp_draft"],
  ["payments", "/pages/payments/index.html"],
  ["payment-transfer", "/pages/payments/transfer.html?bill=bil_0008"],
  ["payment-upload", "/pages/payments/upload.html?bill=bil_0008"],
  ["payment-confirm", "/pages/payments/confirm.html?payment=pay_e1_raka"],
  ["payment-status", "/pages/payments/status.html?groupId=grp_kantor"],
  ["payment-verify", "/pages/payments/verify.html?payment=pay_e1_raka"],
  ["payment-history", "/pages/payments/history.html"],
  ["notifications", "/pages/notifications/index.html"],
  ["profile", "/pages/profile/index.html"],
  ["profile-edit", "/pages/profile/edit.html"],
  ["bank-accounts", "/pages/profile/bank-accounts.html"],
  ["bank-form", "/pages/profile/bank-account-form.html"],
  ["settings", "/pages/profile/settings.html"],
  ["change-password", "/pages/profile/change-password.html"],
  ["faq", "/pages/profile/faq.html"],
  ["privacy", "/pages/profile/privacy.html"],
];

const browser = await chromium.launch({ executablePath: chrome, headless: true });
const context = await browser.newContext({ viewport: { width: 440, height: 956 }, serviceWorkers: "block" });
const page = await context.newPage();
const consoleErrors = [];
page.on("pageerror", (error) => consoleErrors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") consoleErrors.push(message.text());
});

async function signIn() {
  await page.goto(`${base}/pages/auth/sign-in.html`, { waitUntil: "networkidle" });
  await page.fill("#email", "naya@demo.patunganyuk.id");
  await page.fill("#password", "demo123");
  await page.click("[data-submit]");
  await page.waitForURL("**/pages/home/index.html");
}

async function inspect(route) {
  const result = await page.evaluate(() => {
    const width = window.innerWidth;
    const doc = document.documentElement;
    const offenders = [];
    const scrollers = ".home-groups, .tabs, .group-members-row, .split-members, .segmented";
    const nodes = document.querySelectorAll("h1, h2, h3, p, button, a, input, select, textarea, .card, .topbar, .bottom-nav");
    for (const node of nodes) {
      if (node.closest(scrollers)) continue;
      const style = getComputedStyle(node);
      if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) continue;
      const rect = node.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (rect.right > width + 2 || rect.left < -2) {
        offenders.push(`${node.tagName.toLowerCase()}${node.className ? `.${String(node.className).split(/\s+/).slice(0, 2).join(".")}` : ""} [${Math.round(rect.left)},${Math.round(rect.right)}]`);
        if (offenders.length >= 4) break;
      }
    }
    return {
      scrollWidth: doc.scrollWidth,
      innerWidth: width,
      offenders,
      bodyHeight: doc.scrollHeight,
    };
  });
  return result;
}

const failures = [];
for (const width of widths) {
  await page.setViewportSize({ width, height: 956 });
  for (const [label, route] of publicRoutes) {
    await page.goto(`${base}${route}`, { waitUntil: "networkidle" });
    if (route === "/index.html") {
      await page.waitForSelector("#splash", { state: "detached", timeout: 5000 }).catch(() => {});
    }
    await page.waitForTimeout(120);
    const result = await inspect(route);
    if (result.scrollWidth > result.innerWidth + 1 || result.offenders.length) {
      failures.push({ width, label, route, ...result });
    }
  }
  if (width === widths[0]) await signIn();
  for (const [label, route] of appRoutes) {
    await page.goto(`${base}${route}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(120);
    const result = await inspect(route);
    if (result.scrollWidth > result.innerWidth + 1 || result.offenders.length) {
      failures.push({ width, label, route, ...result });
    }
  }
  console.log(`${width}px: ${failures.filter((row) => row.width === width).length} issue(s)`);
}

// Modal and bottom sheet bounds at the smallest viewport.
await page.setViewportSize({ width: 320, height: 720 });
await page.goto(`${base}/pages/groups/detail.html?id=grp_kantor`, { waitUntil: "networkidle" });
await page.click("#manage-members");
await page.waitForSelector(".sheet__panel");
await page.waitForTimeout(350);
const sheet = await page.locator(".sheet__panel").boundingBox();
if (!sheet || sheet.x < 0 || sheet.y < 0 || sheet.x + sheet.width > 320 || sheet.y + sheet.height > 720) {
  failures.push({ width: 320, label: "sheet-bounds", detail: sheet });
}
const sheetOverflow = await page.locator(".sheet__panel").evaluate((node) => node.scrollWidth > node.clientWidth + 1);
if (sheetOverflow) failures.push({ width: 320, label: "sheet-horizontal-overflow" });
await page.keyboard.press("Escape");

await page.goto(`${base}/pages/profile/index.html`, { waitUntil: "networkidle" });
await page.click("#profile-logout");
await page.waitForSelector(".modal__panel");
await page.waitForTimeout(350);
const modal = await page.locator(".modal__panel").boundingBox();
if (!modal || modal.x < 0 || modal.y < 0 || modal.x + modal.width > 320 || modal.y + modal.height > 720) {
  failures.push({ width: 320, label: "modal-bounds", detail: modal });
}

// English preference must not introduce overflow at the two smallest widths.
await page.evaluate(() => {
  localStorage.setItem("pyuk.prefs.v1", JSON.stringify({ language: "en" }));
});
for (const width of [320, 360]) {
  await page.setViewportSize({ width, height: 956 });
  for (const [label, route] of [...publicRoutes, ...appRoutes.slice(0, 14)]) {
    await page.goto(`${base}${route}`, { waitUntil: "networkidle" });
    if (route === "/index.html") {
      await page.waitForSelector("#splash", { state: "detached", timeout: 5000 }).catch(() => {});
    }
    await page.waitForTimeout(100);
    const result = await inspect(route);
    if (result.scrollWidth > result.innerWidth + 1 || result.offenders.length) {
      failures.push({ width, label: `${label}-en`, route, ...result });
    }
  }
}

const bottomNav = await page.locator(".bottom-nav").count();
if (bottomNav) {
  const nav = await page.locator(".bottom-nav").boundingBox();
  if (nav && (nav.x < 0 || nav.x + nav.width > 320)) {
    failures.push({ width: 320, label: "bottom-nav-bounds", detail: nav });
  }
}

console.log("\nRESPONSIVE SUMMARY", JSON.stringify({ checked: widths.length, failures, consoleErrors: consoleErrors.slice(0, 20) }, null, 2));
await browser.close();
if (failures.length || consoleErrors.length) process.exitCode = 1;
