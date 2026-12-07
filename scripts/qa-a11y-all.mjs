import { chromium } from "playwright-core";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const axePath = require.resolve("axe-core/axe.min.js");
const base = "http://127.0.0.1:5173";
const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
const context = await browser.newContext({ viewport: { width: 440, height: 956 }, serviceWorkers: "block" });
const page = await context.newPage();
const errors = [];

async function auditPage(label, route) {
  await page.goto(`${base}${route}`, { waitUntil: "networkidle" });
  if (label === "landing") {
    await page.waitForSelector("#splash", { state: "detached", timeout: 5000 }).catch(() => {});
  }
  await page.waitForTimeout(300);
  await page.addScriptTag({ path: axePath });
  const result = await page.evaluate(async () => await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } }));
  const relevant = result.violations.filter((violation) => ["critical", "serious"].includes(violation.impact));
  if (relevant.length) {
    console.log(`A11Y ${label}: ${relevant.map((violation) => violation.id).join(", ")}`);
    for (const violation of relevant) {
      for (const node of violation.nodes.slice(0, 3)) console.log("  ", violation.id, node.target.join(" "));
    }
  } else {
    console.log(`A11Y OK ${label}`);
  }
}

const publicPages = [
  ["landing", "/index.html"],
  ["sign-in", "/pages/auth/sign-in.html"],
  ["sign-up", "/pages/auth/sign-up.html"],
  ["forgot-password", "/pages/auth/forgot-password.html"],
  ["check-email", "/pages/auth/check-email.html"],
  ["reset-password", "/pages/auth/reset-password.html"],
];
for (const [label, route] of publicPages) await auditPage(label, route);

await page.goto(`${base}/pages/auth/sign-in.html`, { waitUntil: "networkidle" });
await page.fill("#email", "naya@demo.patunganyuk.id");
  await page.fill("#password", "demo123");
  await page.click("[data-submit]");
await page.waitForURL("**/pages/home/index.html");

const pages = [
  ["home", "/pages/home/index.html"],
  ["groups", "/pages/groups/index.html"],
  ["groups-create", "/pages/groups/create.html"],
  ["groups-detail", "/pages/groups/detail.html?id=grp_kantor"],
  ["groups-invitation", "/pages/groups/invitation.html?id=grp_kantor"],
  ["groups-complete", "/pages/groups/complete.html?id=grp_kantor"],
  ["expense-select-group", "/pages/expenses/select-group.html"],
  ["expense-add", "/pages/expenses/add.html?groupId=grp_kantor"],
  ["expense-manual", "/pages/expenses/manual.html?groupId=grp_kantor"],
  ["expense-ocr", "/pages/expenses/ocr-capture.html?groupId=grp_kantor"],
  ["expense-ocr-review", "/pages/expenses/ocr-review.html?id=exp_draft"],
  ["expense-detail", "/pages/expenses/detail.html?id=exp_makan_malam"],
  ["split-equal", "/pages/split-bill/setup.html?expenseId=exp_draft"],
  ["split-payer", "/pages/split-bill/payer.html?expenseId=exp_draft"],
  ["payments", "/pages/payments/index.html"],
  ["payment-transfer", "/pages/payments/transfer.html?bill=bil_0008"],
  ["payment-upload", "/pages/payments/upload.html?bill=bil_0008"],
  ["payment-confirm", "/pages/payments/confirm.html?payment=pay_e1_raka"],
  ["payment-status", "/pages/payments/status.html?bill=bil_0008&payment=pay_e2_naya"],
  ["payment-status-group", "/pages/payments/status.html?groupId=grp_kantor"],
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

for (const [label, route] of pages) await auditPage(label, route);

console.log("ERRORS", errors.length ? errors : "none");
await browser.close();
