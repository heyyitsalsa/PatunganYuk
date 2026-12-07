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

await page.goto(`${base}/pages/expenses/manual.html?groupId=grp_kantor`, { waitUntil: "networkidle" });
await page.fill("#expense-title", "QA Makan Malam");
await page.fill('.item-row [data-field="name"]', "Nasi Goreng");
await page.fill('.item-row [data-field="qty"]', "1");
await page.fill('.item-row [data-field="price"]', "30000");
await page.click("#add-item");
const rows = page.locator(".item-row");
await rows.nth(1).locator('[data-field="name"]').fill("Es Teh");
await rows.nth(1).locator('[data-field="qty"]').fill("2");
await rows.nth(1).locator('[data-field="price"]').fill("5000");
await page.click("#draft-submit");
await page.waitForURL("**/pages/split-bill/setup.html?expenseId=*", { timeout: 15000 });
assert.equal(await page.locator("#split-total").innerText(), "Rp40.000");
assert.ok(await page.locator("#split-next").isEnabled());
await page.click("#split-next");
await page.waitForURL("**/pages/split-bill/payer.html?expenseId=*", { timeout: 15000 });
await page.click("#payer-save");
await page.waitForURL("**/pages/groups/detail.html?id=*", { timeout: 15000 });
const data = await page.evaluate(() => {
  const db = JSON.parse(localStorage.getItem("pyuk.db.v1"));
  const expense = db.data.expenses.find((row) => row.title === "QA Makan Malam");
  return {
    expenseId: expense.id,
    splitStatus: expense.splitStatus,
    allocations: db.data.expense_allocations.filter((bill) => bill.expenseId === expense.id).length,
    sum: db.data.expense_allocations.filter((bill) => bill.expenseId === expense.id).reduce((total, bill) => total + bill.amount, 0),
  };
});
assert.equal(data.splitStatus, "final");
assert.equal(data.allocations, 3);
assert.equal(data.sum, 40000);
console.log("MANUAL FLOW OK", JSON.stringify(data));
console.log("ERRORS", errors.length ? errors : "none");
await browser.close();
if (errors.length) process.exitCode = 1;
