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

async function signIn(email) {
  await page.goto(`${base}/pages/auth/sign-in.html`, { waitUntil: "networkidle" });
  await page.fill("#email", email);
  await page.fill("#password", "demo123");
  await page.click("[data-submit]");
  await page.waitForURL("**/pages/home/index.html");
}

async function logoutSession() {
  await page.evaluate(() => localStorage.removeItem("pyuk.session.v1"));
}

// Landing revision
{
  await page.goto(`${base}/index.html`, { waitUntil: "networkidle" });
  await page.waitForSelector("#splash", { state: "detached", timeout: 5000 }).catch(() => {});
  assert.equal(await page.locator(".landing-brand").count(), 0);
  assert.equal(await page.locator(".landing-lang").count(), 0);
  assert.equal(await page.locator(".landing-note").count(), 0);
  assert.equal(await page.locator(".landing-cta").count(), 1);
  console.log("✔ Landing tanpa logo, toggle bahasa, dan catatan teknis");
}

// Login form and demo-free UI
{
  await page.goto(`${base}/pages/auth/sign-in.html`, { waitUntil: "networkidle" });
  assert.equal(await page.locator(".auth-demo").count(), 0);
  assert.equal(await page.locator("#demo-list").count(), 0);
  await signIn("naya@demo.patunganyuk.id");
  await page.goto(`${base}/pages/profile/settings.html`, { waitUntil: "networkidle" });
  assert.equal(await page.locator("#reset-demo").count(), 0);
  assert.equal((await page.locator("main").innerText()).includes("Data & demo"), false);
  console.log("✔ Login form biasa; panel demo dan reset pengguna tidak tampil");
}

// Prototype flow: manual -> choose group -> split -> payer -> group detail
{
  await page.goto(`${base}/pages/expenses/add.html`, { waitUntil: "networkidle" });
  assert.equal(await page.locator("#group-pill").isHidden(), true);
  await page.click("#manual-choice");
  await page.waitForURL("**/pages/expenses/manual.html");
  assert.equal(await page.locator("#draft-submit").innerText(), "Pilih Grup Tujuan");
  await page.fill("#expense-title", "QA Alur Prototype");
  await page.fill('.item-row [data-field="name"]', "Nasi Goreng");
  await page.fill('.item-row [data-field="price"]', "30000");
  await page.click("#draft-submit");
  await page.waitForURL("**/pages/expenses/select-group.html?expenseId=*", { timeout: 10000 });
  await page.locator(".group-pick").first().click();
  await page.click("#group-continue");
  await page.waitForURL("**/pages/split-bill/setup.html?expenseId=*", { timeout: 10000 });
  await page.click("#split-next");
  await page.waitForURL("**/pages/split-bill/payer.html?expenseId=*", { timeout: 10000 });
  await page.click("#payer-save");
  await page.waitForURL("**/pages/groups/detail.html?id=*", { timeout: 10000 });
  const stored = await page.evaluate(() => {
    const db = JSON.parse(localStorage.getItem("pyuk.db.v1"));
    const expense = db.data.expenses.find((row) => row.title === "QA Alur Prototype");
    return {
      groupId: expense?.groupId,
      status: expense?.splitStatus,
      bills: db.data.expense_allocations.filter((row) => row.expenseId === expense?.id).length,
    };
  });
  assert.equal(stored.status, "final");
  assert.ok(stored.groupId);
  assert.ok(stored.bills > 0);
  console.log("✔ Manual → Pilih Grup Tujuan → Atur Pembagian → Payer → Detail Grup");
}

// Prototype flow: OCR -> review -> choose group -> split
{
  await page.goto(`${base}/pages/expenses/ocr-capture.html`, { waitUntil: "networkidle" });
  await page.setInputFiles("#gallery-input", "Icon-PatunganYuk.png");
  await page.waitForTimeout(250);
  await page.click("#read-receipt");
  await page.waitForURL("**/pages/expenses/ocr-review.html?id=*", { timeout: 10000 });
  assert.equal(await page.locator("#draft-submit").innerText(), "Pilih Grup Tujuan");
  await page.click("#draft-submit");
  await page.waitForURL("**/pages/expenses/select-group.html?expenseId=*", { timeout: 10000 });
  await page.locator(".group-pick").first().click();
  await page.click("#group-continue");
  await page.waitForURL("**/pages/split-bill/setup.html?expenseId=*", { timeout: 10000 });
  console.log("✔ Foto Struk → Hasil Pembacaan → Pilih Grup Tujuan → Atur Pembagian");
}

// Role access: member cannot see or run completion
{
  await logoutSession();
  await signIn("raka@demo.patunganyuk.id");
  await page.goto(`${base}/pages/groups/detail.html?id=grp_kantor`, { waitUntil: "networkidle" });
  assert.equal(await page.locator("#complete-group").isVisible(), false);
  await page.click("#manage-members");
  await page.waitForSelector(".sheet__panel");
  assert.equal(await page.locator("[data-invite-members]").count(), 1);
  await page.keyboard.press("Escape");
  await page.goto(`${base}/pages/groups/complete.html?id=grp_kantor`, { waitUntil: "networkidle" });
  assert.match(page.url(), /groups\/detail\.html\?id=grp_kantor/);
  console.log("✔ Admin tidak melihat Selesaikan Grup, tetap dapat mengundang anggota; bukan-owner ditolak dari halaman complete");

  await logoutSession();
  await signIn("sasa@demo.patunganyuk.id");
  await page.goto(`${base}/pages/groups/detail.html?id=grp_kantor`, { waitUntil: "networkidle" });
  assert.equal(await page.locator("#complete-group").isVisible(), false);
  await page.click("#manage-members");
  await page.waitForSelector(".sheet__panel");
  assert.equal(await page.locator("[data-invite-members]").count(), 0);
  await page.keyboard.press("Escape");
  await page.goto(`${base}/pages/groups/complete.html?id=grp_kantor`, { waitUntil: "networkidle" });
  assert.match(page.url(), /groups\/detail\.html\?id=grp_kantor/);
  console.log("✔ Member biasa tidak melihat Selesaikan Grup maupun aksi undang; direct access ditolak");
}

// Role access: owner sees completion and only succeeds when paid
{
  await logoutSession();
  await signIn("naya@demo.patunganyuk.id");
  await page.goto(`${base}/pages/groups/detail.html?id=grp_kantor`, { waitUntil: "networkidle" });
  assert.equal(await page.locator("#complete-group").isVisible(), true);
  await page.click("#complete-group");
  await page.waitForURL("**/groups/complete.html?id=grp_kantor");
  assert.equal(await page.locator("#complete-submit").isDisabled(), true);
  await page.goto(`${base}/pages/groups/complete.html?id=grp_bandung`, { waitUntil: "networkidle" });
  assert.equal(await page.locator("#complete-submit").isDisabled(), true);
  await page.evaluate(() => {
    const db = JSON.parse(localStorage.getItem("pyuk.db.v1"));
    for (const bill of db.data.expense_allocations.filter((row) => row.groupId === "grp_bandung")) {
      bill.status = "verified";
      bill.payableAmount = 0;
    }
    localStorage.setItem("pyuk.db.v1", JSON.stringify(db));
  });
  await page.reload({ waitUntil: "networkidle" });
  assert.equal(await page.locator("#complete-submit").isDisabled(), false);
  await page.click("#complete-submit");
  await page.waitForSelector(".modal__panel");
  await page.click(".modal__panel .btn--primary");
  await page.waitForURL("**/groups/detail.html?id=grp_bandung", { timeout: 15000 });
  const status = await page.evaluate(() => JSON.parse(localStorage.getItem("pyuk.db.v1")).data.groups.find((row) => row.id === "grp_bandung").status);
  assert.equal(status, "completed");
  console.log("✔ Owner hanya dapat menyelesaikan grup setelah seluruh tagihan lunas");
}

// Data persists after refresh and language changes via profile settings
{
  await page.reload({ waitUntil: "networkidle" });
  const persisted = await page.evaluate(() => JSON.parse(localStorage.getItem("pyuk.db.v1")).data.groups.find((row) => row.id === "grp_bandung").status);
  assert.equal(persisted, "completed");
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
  console.log("✔ Data bertahan setelah refresh; bahasa diubah dari Pengaturan");
}

console.log("\nPROTOTYPE FLOW SUMMARY", JSON.stringify({ errors }, null, 2));
await browser.close();
if (errors.length) process.exitCode = 1;
