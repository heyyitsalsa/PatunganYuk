import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const base = "http://127.0.0.1:5173";
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await context.newPage();
const errors = [];
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});
page.on("pageerror", (error) => errors.push(error.message));

await page.goto(`${base}/index.html`, { waitUntil: "networkidle" });
await page.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 20000 });
const manifest = await page.evaluate(async () => {
  const response = await fetch("/manifest.webmanifest");
  const json = await response.json();
  return { status: response.status, name: json.name, icons: json.icons.length, display: json.display };
});
assert.equal(manifest.status, 200);
assert.equal(manifest.name, "PatunganYuk");
assert.ok(manifest.icons >= 3);
console.log("✔ Manifest", JSON.stringify(manifest));

await page.goto(`${base}/pages/auth/sign-in.html`, { waitUntil: "networkidle" });
await page.fill("#email", "naya@demo.patunganyuk.id");
  await page.fill("#password", "demo123");
  await page.click("[data-submit]");
await page.waitForURL("**/pages/home/index.html");
await page.waitForSelector("#home-name");
const name = await page.locator("#home-name").innerText();

await context.setOffline(true);
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForSelector("#home-name", { timeout: 15000 });
assert.equal(await page.locator("#home-name").innerText(), name);
assert.ok(await page.locator(".home-group").count() >= 2);
console.log("✔ Offline reload Beranda menampilkan data lokal");

await page.goto(`${base}/index.html`, { waitUntil: "domcontentloaded" });
await page.waitForSelector(".landing-title", { timeout: 15000 });
console.log("✔ Offline landing dari cache");

await context.setOffline(false);
console.log("ERRORS", errors.length ? errors : "none");
await browser.close();
if (errors.length) process.exitCode = 1;
