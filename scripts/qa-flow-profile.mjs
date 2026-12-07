import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const base = "http://127.0.0.1:5173";
const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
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

await page.goto(`${base}/pages/profile/edit.html`, { waitUntil: "networkidle" });
await page.fill("#edit-name", "Naya QA");
await page.fill("#edit-phone", "+6281299999999");
await page.click("#save-profile");
await page.waitForURL("**/pages/profile/index.html");
assert.equal(await page.locator("#profile-name").innerText(), "Naya QA");

await page.goto(`${base}/pages/profile/bank-account-form.html`, { waitUntil: "networkidle" });
const before = await page.evaluate(() => JSON.parse(localStorage.getItem("pyuk.db.v1")).data.bank_accounts.filter((row) => row.userId === "usr_naya" && !row.deletedAt).length);
await page.fill("#bank-holder", "Naya QA");
await page.selectOption("#bank-name", "SMD|Bank Samudra");
await page.fill("#bank-number", "999888777666");
await page.click("#bank-save");
await page.waitForURL("**/bank-accounts.html");
const after = await page.evaluate(() => JSON.parse(localStorage.getItem("pyuk.db.v1")).data.bank_accounts.filter((row) => row.userId === "usr_naya" && !row.deletedAt).length);
assert.equal(after, before + 1);

await page.goto(`${base}/pages/profile/settings.html`, { waitUntil: "networkidle" });
await page.selectOption("#language-select", "en");
await page.click("#save-settings");
await page.waitForURL("**/pages/profile/index.html");
const lang = await page.evaluate(() => JSON.parse(localStorage.getItem("pyuk.db.v1")).data.users.find((row) => row.id === "usr_naya").settings.language);
assert.equal(lang, "en");
console.log("PROFILE FLOW OK", JSON.stringify({ name: "Naya QA", banksBefore: before, banksAfter: after, language: lang }));
console.log("ERRORS", errors.length ? errors : "none");
await browser.close();
if (errors.length) process.exitCode = 1;
