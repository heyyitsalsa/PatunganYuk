import { chromium } from "playwright-core";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "docs", "qa", "pages");
fs.mkdirSync(out, { recursive: true });
const base = "http://127.0.0.1:5173";
const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
const context = await browser.newContext({ viewport: { width: 440, height: 956 }, serviceWorkers: "block" });
const page = await context.newPage();
const pages = [
  ["landing", "/index.html"],
  ["sign-in", "/pages/auth/sign-in.html"],
  ["sign-up", "/pages/auth/sign-up.html"],
  ["forgot-password", "/pages/auth/forgot-password.html"],
  ["check-email", "/pages/auth/check-email.html"],
  ["styleguide", "/pages/dev/styleguide.html"],
];
for (const [label, route] of pages) {
  await page.goto(`${base}${route}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(label === "landing" ? 1600 : 400);
  await page.screenshot({ path: path.join(out, `${label}.png`) });
  console.log("OK", label);
}
await browser.close();
