import { chromium } from "playwright-core";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const axePath = require.resolve("axe-core/axe.min.js");
const base = "http://127.0.0.1:5173";
const chrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";

const browser = await chromium.launch({ executablePath: chrome, headless: true });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
const page = await context.newPage();
const errors = [];
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});
page.on("pageerror", (error) => errors.push(error.message));

async function audit(label) {
  await page.addScriptTag({ path: axePath });
  const result = await page.evaluate(async () => {
    return await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] },
    });
  });
  const relevant = result.violations.filter((violation) => ["critical", "serious"].includes(violation.impact));
  console.log(`\n[${label}] violations=${result.violations.length} serious/critical=${relevant.length}`);
  for (const violation of relevant) {
    console.log(`- ${violation.id} (${violation.impact}): ${violation.help}`);
    for (const node of violation.nodes.slice(0, 4)) console.log("  ", node.target.join(" "));
  }
}

async function noOverflow(label) {
  const data = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  if (data.scrollWidth > data.innerWidth) console.log(`OVERFLOW ${label}: ${data.scrollWidth} > ${data.innerWidth}`);
}

await page.goto(`${base}/index.html`, { waitUntil: "networkidle" });
await page.waitForTimeout(1200);
await audit("landing");
await page.goto(`${base}/pages/auth/sign-in.html`, { waitUntil: "networkidle" });
await page.waitForSelector("#email");
await audit("sign-in");
await page.goto(`${base}/pages/auth/sign-up.html`, { waitUntil: "networkidle" });
await audit("sign-up");
await page.goto(`${base}/pages/auth/forgot-password.html`, { waitUntil: "networkidle" });
await audit("forgot-password");
await page.goto(`${base}/pages/auth/check-email.html`, { waitUntil: "networkidle" });
await audit("check-email");
await page.goto(`${base}/pages/dev/styleguide.html`, { waitUntil: "networkidle" });
await page.waitForTimeout(300);
await audit("styleguide");

await page.goto(`${base}/pages/auth/sign-in.html`, { waitUntil: "networkidle" });
await page.fill("#email", "naya@demo.patunganyuk.id");
await page.fill("#password", "demo123");
await page.click("[data-submit]");
await page.waitForURL("**/pages/home/index.html");
await page.waitForSelector("#home-name");
await audit("home");

for (const width of [320, 390, 768, 1440]) {
  await page.setViewportSize({ width, height: 900 });
  for (const path of ["pages/auth/sign-in.html", "pages/auth/sign-up.html", "pages/auth/forgot-password.html", "pages/dev/styleguide.html", "pages/home/index.html"]) {
    await page.goto(`${base}/${path}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(250);
    await noOverflow(`${path} @${width}`);
  }
}

console.log("\nERRORS", errors.length ? errors : "none");
await browser.close();
