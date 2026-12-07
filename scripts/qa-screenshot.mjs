import { chromium } from "playwright-core";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "docs", "qa");
fs.mkdirSync(outDir, { recursive: true });

const base = process.env.BASE_URL ?? "http://127.0.0.1:5173";
const chrome = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

const browser = await chromium.launch({
  executablePath: fs.existsSync(chrome) ? chrome : undefined,
  headless: true,
  args: ["--disable-gpu", "--hide-scrollbars"],
});

const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
const page = await context.newPage();
const errors = [];
page.on("console", (message) => {
  if (message.type() === "error") errors.push(`console: ${message.text()}`);
});
page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));

async function inspect(label) {
  const metrics = await page.evaluate(() => {
    const box = (selector) => {
      const node = document.querySelector(selector);
      if (!node) return null;
      const rect = node.getBoundingClientRect();
      return { x: Math.round(rect.x), y: Math.round(rect.y), w: Math.round(rect.width), h: Math.round(rect.height) };
    };
    return {
      viewport: { w: window.innerWidth, h: window.innerHeight },
      scroll: { w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight },
      overflow: document.documentElement.scrollWidth > window.innerWidth,
      content: box(".landing-content"),
      subtitle: box(".landing-subtitle"),
      cta: box(".landing-cta"),
      lang: box(".landing-lang"),
      heroArt: box(".landing-hero__art"),
      homeTotal: box(".home-total"),
      groupCard: box(".home-group"),
    };
  });
  console.log(`\n[${label}]`, JSON.stringify(metrics, null, 2));
  return metrics;
}

await page.goto(`${base}/index.html`, { waitUntil: "networkidle" });
await page.waitForTimeout(1400);
await inspect("landing 390");
await page.screenshot({ path: path.join(outDir, "landing-390.png"), fullPage: false });

await page.goto(`${base}/pages/auth/sign-in.html`, { waitUntil: "networkidle" });
await page.waitForSelector("#email", { timeout: 15000 });
await inspect("sign-in 390");
await page.screenshot({ path: path.join(outDir, "sign-in-390.png"), fullPage: false });

await page.fill("#email", "naya@demo.patunganyuk.id");
await page.fill("#password", "demo123");
await page.click("[data-submit]");
await page.waitForURL("**/pages/home/index.html", { timeout: 15000 });
await page.waitForTimeout(900);
await inspect("home 390");
await page.screenshot({ path: path.join(outDir, "home-390.png"), fullPage: false });

await page.goto(`${base}/pages/dev/styleguide.html`, { waitUntil: "networkidle" });
await page.waitForTimeout(500);
await inspect("styleguide 390");
await page.screenshot({ path: path.join(outDir, "styleguide-390.png"), fullPage: false });

await page.setViewportSize({ width: 1440, height: 900 });
await page.goto(`${base}/index.html`, { waitUntil: "networkidle" });
await page.waitForTimeout(1200);
await inspect("landing 1440");
await page.screenshot({ path: path.join(outDir, "landing-1440.png"), fullPage: false });

console.log("\nERRORS:", errors.length ? JSON.stringify(errors, null, 2) : "none");
await browser.close();
