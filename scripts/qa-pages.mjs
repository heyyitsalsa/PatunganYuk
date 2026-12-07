import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "docs", "qa", "pages");
fs.mkdirSync(outDir, { recursive: true });
const base = "http://127.0.0.1:5173";

const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const context = await browser.newContext({ viewport: { width: 440, height: 956 }, serviceWorkers: "block" });
const page = await context.newPage();
let current = "";
const errors = [];
page.on("console", (message) => {
  if (message.type() === "error") errors.push(`${current}: ${message.text()}`);
});
page.on("pageerror", (error) => errors.push(`${current}: ${error.message}`));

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
  ["groups-invitations", "/pages/groups/invitations.html"],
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

for (const [label, route] of pages) {
  current = label;
  try {
    await page.goto(`${base}${route}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(450);
    const metrics = await page.evaluate(() => ({
      title: document.title,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      bodyText: document.body.innerText.slice(0, 120).replace(/\n/g, " | "),
    }));
    const overflow = metrics.scrollWidth > metrics.innerWidth;
    console.log(`${overflow ? "OVERFLOW" : "OK"} ${label} — ${metrics.title} — ${metrics.scrollWidth}/${metrics.innerWidth}`);
    await page.screenshot({ path: path.join(outDir, `${label}.png`), fullPage: false });
  } catch (error) {
    console.log(`FAIL ${label}: ${error.message}`);
    errors.push(`${label}: ${error.message}`);
  }
}

console.log("\nERRORS", errors.length ? JSON.stringify(errors, null, 2) : "none");
await browser.close();
if (errors.length) process.exitCode = 1;
