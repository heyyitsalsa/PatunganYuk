import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const base = process.env.BASE_URL ?? "http://127.0.0.1:5173";
const chrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({ executablePath: chrome, headless: true });
const context = await browser.newContext({ viewport: { width: 440, height: 956 }, serviceWorkers: "block" });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error" && !/favicon/i.test(message.text())) errors.push(message.text());
});

async function login(target = page, email = "naya@demo.patunganyuk.id") {
  await target.goto(`${base}/pages/auth/sign-in.html`, { waitUntil: "networkidle" });
  await target.fill("#email", email);
  await target.fill("#password", "demo123");
  await target.click("[data-submit]");
  await target.waitForURL("**/pages/home/index.html");
}

await login();
await page.goto(`${base}/pages/groups/create.html`, { waitUntil: "networkidle" });
await page.setInputFiles("#avatar-input", "Icon-PatunganYuk.png");
await page.waitForTimeout(500);
const previewSrc = await page.locator("#group-avatar img").getAttribute("src");
assert.ok(previewSrc?.startsWith("data:image/"));
await page.fill("#title", "Grup Foto QA");
await page.click("#create-submit");
await page.waitForURL("**/pages/groups/invitation.html?id=*", { timeout: 15000 });
const groupId = new URL(page.url()).searchParams.get("id");
assert.ok(groupId);

const stored = await page.evaluate((id) => {
  const db = JSON.parse(localStorage.getItem("pyuk.db.v1"));
  const group = db.data.groups.find((row) => row.id === id);
  return { avatarDataUrl: group?.avatarDataUrl, avatarMediaId: group?.avatarMediaId };
}, groupId);
assert.ok(stored.avatarDataUrl?.startsWith("data:image/"));
assert.ok(stored.avatarMediaId);
console.log("✔ Foto grup tersimpan sebagai data URL + media ID");

// Second tab for live sync checks.
const live = await context.newPage();
live.on("pageerror", (error) => errors.push(error.message));
await live.goto(`${base}/pages/home/index.html`, { waitUntil: "networkidle" });
const homeCard = live.locator(`[data-group-avatar="${groupId}"]`);
assert.equal(await homeCard.locator("img").count(), 1);
const firstSrc = await homeCard.locator("img").getAttribute("src");
assert.ok(firstSrc?.startsWith("data:image/"));
console.log("✔ Foto grup tampil di Beranda");

await page.goto(`${base}/pages/groups/detail.html?id=${groupId}`, { waitUntil: "networkidle" });
assert.equal(await page.locator("#group-icon img").count(), 1);
console.log("✔ Foto grup tampil di Detail Grup");

await page.goto(`${base}/pages/groups/index.html`, { waitUntil: "networkidle" });
const listCard = page.locator(`[data-group-avatar="${groupId}"]`);
assert.equal(await listCard.locator("img").count(), 1);
console.log("✔ Foto grup tampil di Daftar Grup");

// Replace the photo from Detail Grup; both detail and the other tab should update.
await page.goto(`${base}/pages/groups/detail.html?id=${groupId}`, { waitUntil: "networkidle" });
await page.click("#manage-members");
await page.waitForSelector(".sheet__panel");
await page.setInputFiles("#group-photo-input", "docs/qa/pages/home.png");
await page.waitForFunction(
  (previous) => document.querySelector("#group-icon img")?.getAttribute("src") !== previous,
  firstSrc,
  { timeout: 15000 },
);
const secondSrc = await page.locator("#group-icon img").getAttribute("src");
assert.ok(secondSrc?.startsWith("data:image/"));
assert.notEqual(secondSrc, firstSrc);
await live.waitForFunction(
  ({ id, expected }) =>
    document.querySelector(`[data-group-avatar="${id}"] img`)?.getAttribute("src") === expected,
  { id: groupId, expected: secondSrc },
  { timeout: 15000 },
);
const liveSrc = await homeCard.locator("img").getAttribute("src");
assert.equal(liveSrc, secondSrc);
console.log("✔ Ganti foto grup langsung memperbarui Detail Grup dan tab Beranda");

await page.reload({ waitUntil: "networkidle" });
assert.equal(await page.locator("#group-icon img").getAttribute("src"), secondSrc);
await page.evaluate(() => localStorage.removeItem("pyuk.session.v1"));
await login(page);
await page.goto(`${base}/pages/home/index.html`, { waitUntil: "networkidle" });
assert.equal(await page.locator(`[data-group-avatar="${groupId}"] img`).getAttribute("src"), secondSrc);
console.log("✔ Foto grup bertahan setelah refresh dan login ulang");

// Only managers (owner/admin) get the change-photo control.
await page.evaluate(() => localStorage.removeItem("pyuk.session.v1"));
await login(page, "raka@demo.patunganyuk.id");
await page.goto(`${base}/pages/groups/detail.html?id=grp_kantor`, { waitUntil: "networkidle" });
await page.click("#manage-members");
await page.waitForSelector(".sheet__panel");
assert.equal(await page.locator("[data-change-group-photo]").count(), 1);
console.log("✔ Admin dapat melihat aksi ubah foto grup");

await page.evaluate(() => localStorage.removeItem("pyuk.session.v1"));
await login(page, "sasa@demo.patunganyuk.id");
await page.goto(`${base}/pages/groups/detail.html?id=grp_kantor`, { waitUntil: "networkidle" });
await page.click("#manage-members");
await page.waitForSelector(".sheet__panel");
assert.equal(await page.locator("[data-change-group-photo]").count(), 0);
console.log("✔ Member biasa tidak melihat aksi ubah foto grup");

// A photo set by the owner is visible to other members of the same group.
await page.evaluate(() => localStorage.removeItem("pyuk.session.v1"));
await login(page);
await page.goto(`${base}/pages/groups/detail.html?id=grp_kantor`, { waitUntil: "networkidle" });
await page.click("#manage-members");
await page.waitForSelector(".sheet__panel");
await page.setInputFiles("#group-photo-input", "docs/qa/pages/home.png");
await page.waitForFunction(
  () => Boolean(document.querySelector("#group-icon img")),
  undefined,
  { timeout: 15000 },
);
await page.evaluate(() => localStorage.removeItem("pyuk.session.v1"));
await login(page, "sasa@demo.patunganyuk.id");
await page.goto(`${base}/pages/home/index.html`, { waitUntil: "networkidle" });
assert.equal(await page.locator('[data-group-avatar="grp_kantor"] img').count(), 1);
await page.goto(`${base}/pages/groups/detail.html?id=grp_kantor`, { waitUntil: "networkidle" });
assert.equal(await page.locator("#group-icon img").count(), 1);
console.log("✔ Foto grup terlihat oleh anggota lain pada grup yang sama");

console.log("\nGROUP PHOTO SUMMARY", JSON.stringify({ groupId, errors }, null, 2));
await browser.close();
if (errors.length) process.exitCode = 1;
