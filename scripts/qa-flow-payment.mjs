import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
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

async function signIn(index = 0) {
  const account = index === 1
    ? { email: "raka@demo.patunganyuk.id", password: "demo123" }
    : { email: "naya@demo.patunganyuk.id", password: "demo123" };
  await page.goto(`${base}/pages/auth/sign-in.html`, { waitUntil: "networkidle" });
  await page.fill("#email", account.email);
  await page.fill("#password", account.password);
  await page.click("[data-submit]");
  await page.waitForURL("**/pages/home/index.html");
}

await signIn(0); // Naya
await page.goto(`${base}/pages/payments/upload.html?bill=bil_0008`, { waitUntil: "networkidle" });
await page.setInputFiles("#proof-input", path.join(root, "Icon-PatunganYuk.png"));
await page.waitForTimeout(400);
await page.click("#upload-submit");
await page.waitForURL("**/payments/confirm.html?payment=*", { timeout: 20000 });
const paymentId = new URL(page.url()).searchParams.get("payment");
assert.ok(paymentId);
console.log("PAYMENT CREATED", paymentId);

await page.evaluate(() => localStorage.removeItem("pyuk.session.v1"));
await signIn(1); // Raka, the payee for bil_0008
await page.goto(`${base}/pages/payments/verify.html?payment=${paymentId}`, { waitUntil: "networkidle" });
await page.waitForSelector("#approve-payment");
await page.click("#approve-payment");
await page.waitForSelector(".modal__panel");
await page.click(".modal__panel .btn--primary");
await page.waitForURL("**/payments/status.html?*", { timeout: 20000 });

const data = await page.evaluate(() => {
  const db = JSON.parse(localStorage.getItem("pyuk.db.v1"));
  return {
    bill: db.data.expense_allocations.find((row) => row.id === "bil_0008"),
    payment: db.data.payments.find((row) => row.id === "pay_e2_naya"),
  };
});
assert.equal(data.bill.status, "verified");
console.log("PAYMENT VERIFY OK", JSON.stringify({ billStatus: data.bill.status, paid: data.bill.paidAmount, oldPayment: data.payment.status }));
console.log("ERRORS", errors.length ? errors : "none");
await browser.close();
if (errors.length) process.exitCode = 1;
