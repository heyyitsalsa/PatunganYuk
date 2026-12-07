import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const base = "http://127.0.0.1:5173";
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const context = await browser.newContext({ viewport: { width: 440, height: 956 }, serviceWorkers: "block" });
const page = await context.newPage();
const errors = [];
page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
page.on("pageerror", (error) => errors.push(error.message));

await page.goto(`${base}/pages/auth/sign-in.html`, { waitUntil: "networkidle" });
await page.fill("#email", "naya@demo.patunganyuk.id");
  await page.fill("#password", "demo123");
  await page.click("[data-submit]");
await page.waitForURL("**/pages/home/index.html");

await page.goto(`${base}/pages/split-bill/setup.html?expenseId=exp_draft`, { waitUntil: "networkidle" });
await page.click('[data-method="custom"]');
await page.waitForTimeout(300);

const nasi = '[data-item-check="itm_e6_nasi"][data-item-member="mem_naya_kantor"]';
const teh = '[data-item-check="itm_e6_teh"][data-item-member="mem_naya_kantor"]';
await page.check(nasi);
await page.waitForTimeout(150);
await page.click('[data-qty-step="1"][data-item-id="itm_e6_nasi"][data-member-id="mem_naya_kantor"]');
await page.waitForTimeout(150);
await page.check(teh);
await page.waitForTimeout(150);
await page.click('[data-qty-step="1"][data-item-id="itm_e6_teh"][data-member-id="mem_naya_kantor"]');
await page.waitForTimeout(350);

const validText = await page.locator("#item-valid").innerText();
const disabled = await page.locator("#split-next").isDisabled();
console.log("ITEM VALIDATION", validText, "disabled=", disabled);
assert.equal(disabled, false);
await page.click("#split-next");
await page.waitForURL("**/payer.html?expenseId=*", { timeout: 15000 });
await page.click("#payer-save");
await page.waitForURL("**/groups/detail.html?id=*", { timeout: 15000 });

const data = await page.evaluate(() => {
  const db = JSON.parse(localStorage.getItem("pyuk.db.v1"));
  const expense = db.data.expenses.find((row) => row.id === "exp_draft");
  const bills = db.data.expense_allocations.filter((bill) => bill.expenseId === "exp_draft");
  const items = db.data.item_allocations.filter((row) => row.expenseId === "exp_draft");
  return { status: expense.splitStatus, bills: bills.map((b) => b.amount), sum: bills.reduce((total, b) => total + b.amount, 0), items: items.map((i) => ({ member: i.memberId, units: i.units, amount: i.amount })) };
});
assert.equal(data.status, "final");
assert.equal(data.sum, 70000);
assert.ok(data.items.length >= 2);
console.log("ITEM FLOW OK", JSON.stringify(data));
console.log("ERRORS", errors.length ? errors : "none");
await browser.close();
if (errors.length) process.exitCode = 1;
