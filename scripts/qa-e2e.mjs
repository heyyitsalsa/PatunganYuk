import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const base = process.env.BASE_URL ?? "http://127.0.0.1:5173";
const chrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({ executablePath: chrome, headless: true });
const results = [];
const errors = [];

function record(name, detail = "") {
  results.push({ name, detail });
  console.log(`✔ ${name}${detail ? ` — ${detail}` : ""}`);
}

async function makeContext(viewport = { width: 390, height: 844 }) {
  const context = await browser.newContext({ viewport, serviceWorkers: "block" });
  const page = await context.newPage();
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return { context, page };
}

async function assertNoOverflow(page, label) {
  const data = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  assert.ok(data.scrollWidth <= data.innerWidth, `${label}: overflow ${data.scrollWidth} > ${data.innerWidth}`);
}

async function signInDemo(page, email = "naya@demo.patunganyuk.id") {
  await page.goto(`${base}/pages/auth/sign-in.html`, { waitUntil: "networkidle" });
  await page.fill("#email", email);
  await page.fill("#password", "demo123");
  await page.click("[data-submit]");
  await page.waitForURL("**/pages/home/index.html");
  await page.waitForSelector(".home-group");
}

// 1. Auth: wrong password
{
  const { context, page } = await makeContext();
  await page.goto(`${base}/pages/auth/sign-in.html`, { waitUntil: "networkidle" });
  await page.fill("#email", "naya@demo.patunganyuk.id");
  await page.fill("#password", "salah");
  await page.click("[data-submit]");
  await page.waitForSelector(".auth-error.is-visible");
  assert.match(await page.locator(".auth-error").innerText(), /salah/i);
  record("Sign in menolak kata sandi salah");
  await context.close();
}

// 2. Sign up -> home
{
  const { context, page } = await makeContext();
  await page.goto(`${base}/pages/auth/sign-up.html`, { waitUntil: "networkidle" });
  await page.fill("#name", "Tari QA");
  await page.fill("#email", "tari.qa@demo.patunganyuk.id");
  await page.fill("#phone", "+6281200000099");
  await page.fill("#password", "rahasia123");
  await page.fill("#confirm-password", "rahasia123");
  await page.click("[data-submit]");
  await page.waitForURL("**/pages/home/index.html");
  await page.waitForSelector("#home-name");
  assert.equal(await page.locator("#home-name").innerText(), "Tari");
  record("Sign up membuat akun dan masuk ke Beranda");
  await context.close();
}

// 3. Forgot -> reset -> sign in with new password
{
  const { context, page } = await makeContext();
  await page.goto(`${base}/pages/auth/forgot-password.html`, { waitUntil: "networkidle" });
  await page.fill("#email", "naya@demo.patunganyuk.id");
  await page.click("[data-submit]");
  await page.waitForURL("**/check-email.html");
  const href = await page.locator("#open-reset-link").getAttribute("href");
  assert.ok(href?.includes("token="), "reset link missing token");
  await page.goto(`${base}/pages/auth/${href}`);
  await page.fill("#password", "baru12345");
  await page.fill("#confirm-password", "baru12345");
  await page.click("[data-submit]");
  await page.waitForURL("**/sign-in.html");
  await page.fill("#email", "naya@demo.patunganyuk.id");
  await page.fill("#password", "baru12345");
  await page.click("[data-submit]");
  await page.waitForURL("**/pages/home/index.html");
  record("Forgot/reset password end-to-end");
  await context.close();
}

// 4. Language persistence, logout, and viewport audit
{
  const { context, page } = await makeContext({ width: 390, height: 844 });
  await signInDemo(page);
  await page.goto(`${base}/pages/profile/settings.html`, { waitUntil: "networkidle" });
  await page.selectOption("#language-select", "en");
  await page.click("#save-settings");
  await page.waitForURL("**/pages/profile/index.html");
  await page.reload({ waitUntil: "networkidle" });
  assert.equal(await page.locator("html").getAttribute("lang"), "en");
  await page.goto(`${base}/pages/profile/settings.html`, { waitUntil: "networkidle" });
  await page.selectOption("#language-select", "id");
  await page.click("#save-settings");
  await page.waitForURL("**/pages/profile/index.html");
  record("Bahasa ID/EN tersimpan setelah refresh");
  for (const width of [320, 360, 375, 390, 414, 440, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${base}/index.html`, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    await assertNoOverflow(page, `landing ${width}`);
    await page.goto(`${base}/pages/home/index.html`, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    await assertNoOverflow(page, `home ${width}`);
  }
  record("Tidak ada horizontal overflow 320–1920");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${base}/pages/home/index.html`, { waitUntil: "networkidle" });
  await page.click("[data-nav-key='profile']");
  await page.waitForURL("**/pages/profile/index.html");
  await page.click("#profile-logout");
  await page.waitForSelector(".modal__panel");
  await page.click(".modal__panel .btn--danger-solid");
  await page.waitForURL("**/index.html");
  record("Logout dengan confirmation modal");
  await context.close();
}

// 5. Group detail, notifications, create group
{
  const { context, page } = await makeContext();
  await signInDemo(page);
  await page.click(".home-group");
  await page.waitForURL("**/pages/groups/detail.html?id=*");
  assert.match(await page.locator("#group-name").innerText(), /Makan Siang Kantor/);
  record("Card grup membuka detail grup");
  await page.goto(`${base}/pages/home/index.html`, { waitUntil: "networkidle" });

  await page.click(".home-bell");
  await page.waitForURL("**/pages/notifications/index.html");
  assert.match(await page.locator("#notification-list").innerText(), /Notifikasi|Baru|Sebelumnya/i);
  record("Bell membuka halaman notifikasi");
  await page.goto(`${base}/pages/home/index.html`, { waitUntil: "networkidle" });

  await page.click("[data-action='create-group']");
  await page.waitForURL("**/pages/groups/create.html");
  await page.fill("#title", "Grup QA E2E");
  await page.click("#create-submit");
  await page.waitForURL("**/pages/groups/invitation.html?id=*");
  assert.match(await page.locator("#invite-group-name").innerText(), /Grup QA E2E/);
  record("Membuat grup baru dari Beranda");
  await context.close();
}

// 6. Reset test data through the unlinked dev utility
{
  const { context, page } = await makeContext();
  await signInDemo(page);
  await page.goto(`${base}/pages/dev/reset-data.html`, { waitUntil: "networkidle" });
  await page.click("#reset-data");
  await page.waitForURL("**/index.html", { timeout: 15000 });
  await signInDemo(page);
  assert.equal(await page.locator("#home-name").innerText(), "Naya");
  record("Reset data pengujian mengembalikan data awal");
  await context.close();
}

console.log("\nSUMMARY", JSON.stringify({ passed: results.length, errors }, null, 2));
await browser.close();
if (errors.length) process.exitCode = 1;
