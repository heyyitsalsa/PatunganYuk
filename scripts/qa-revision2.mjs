import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const base = process.env.BASE_URL ?? "http://127.0.0.1:5173";
const chrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({ executablePath: chrome, headless: true });
const results = [];
const errors = [];

function pass(name, detail = "") {
  results.push(name);
  console.log(`✔ ${name}${detail ? ` — ${detail}` : ""}`);
}

async function newPage(viewport = { width: 440, height: 956 }) {
  const context = await browser.newContext({ viewport, serviceWorkers: "block" });
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && !/favicon/i.test(message.text())) errors.push(message.text());
  });
  return { context, page };
}

async function login(page, email = "naya@demo.patunganyuk.id") {
  await page.goto(`${base}/pages/auth/sign-in.html`, { waitUntil: "networkidle" });
  await page.fill("#email", email);
  await page.fill("#password", "demo123");
  await page.click("[data-submit]");
  await page.waitForURL("**/pages/home/index.html");
}

async function logout(page) {
  await page.evaluate(() => localStorage.removeItem("pyuk.session.v1"));
}

// 1. Profile photo sync, persistence, and profile header
{
  const { context, page } = await newPage();
  await login(page);
  await page.goto(`${base}/pages/profile/edit.html`, { waitUntil: "networkidle" });
  await page.setInputFiles("#avatar-input", "Icon-PatunganYuk.png");
  await page.waitForTimeout(400);
  await page.click("#save-profile");
  await page.waitForURL("**/pages/profile/index.html");
  assert.equal(await page.locator("#profile-avatar img").count(), 1);
  await page.goto(`${base}/pages/home/index.html`, { waitUntil: "networkidle" });
  assert.equal(await page.locator("#home-avatar img").count(), 1);
  await page.goto(`${base}/pages/groups/detail.html?id=grp_kantor`, { waitUntil: "networkidle" });
  assert.ok(await page.locator(".group-members-row .avatar img").count() >= 1);
  await logout(page);
  await login(page);
  assert.equal(await page.locator("#home-avatar img").count(), 1);
  await page.goto(`${base}/pages/profile/index.html`, { waitUntil: "networkidle" });
  assert.equal(await page.locator("[data-back]").count(), 0);
  pass("Foto profil tersinkron di Profil/Beranda/anggota dan bertahan setelah login ulang");
  pass("Halaman Profil tidak memiliki tombol Back");
  await context.close();
}

// 2. Context-aware app back + browser back
{
  const { context, page } = await newPage();
  await login(page);
  const back = async () => {
    await page.locator("[data-back]").click();
    await page.waitForTimeout(300);
  };
  await page.click(".bottom-nav__fab");
  await page.waitForURL("**/expenses/add.html");
  await page.click("#manual-choice");
  await page.waitForURL("**/expenses/manual.html");
  await back();
  assert.match(page.url(), /expenses\/add\.html/);
  await back();
  assert.match(page.url(), /home\/index\.html/);
  pass("Back aplikasi: Beranda → Tambah → Manual → Tambah → Beranda");

  await page.click(".bottom-nav__fab");
  await page.waitForURL("**/expenses/add.html");
  await page.click("#manual-choice");
  await page.waitForURL("**/expenses/manual.html");
  await page.goBack();
  await page.waitForTimeout(350);
  assert.match(page.url(), /expenses\/add\.html/);
  await page.goBack();
  await page.waitForTimeout(350);
  assert.match(page.url(), /home\/index\.html/);
  pass("Tombol Back browser konsisten dengan alur aplikasi");

  await page.goto(`${base}/pages/expenses/add.html`, { waitUntil: "networkidle" });
  await page.evaluate(() => sessionStorage.removeItem("pyuk.nav.stack.v1"));
  await page.reload({ waitUntil: "networkidle" });
  await back();
  assert.match(page.url(), /home\/index\.html/);
  pass("Fallback halaman Tambah Pengeluaran langsung ke Beranda");
  await context.close();
}

// 3. Item-based split calculations
{
  const { context, page } = await newPage();
  await login(page);
  await page.goto(`${base}/pages/split-bill/setup.html?expenseId=exp_draft`, { waitUntil: "networkidle" });
  await page.click('[data-method="custom"]');
  await page.waitForTimeout(150);
  await page.click('[data-custom-mode="item"]');
  await page.waitForTimeout(150);
  const member = page.locator("#item-members .split-member").first();
  await page.waitForTimeout(250);
  await page.locator("#item-members .split-member").first().locator("[data-item-check]").nth(0).check();
  await page.waitForTimeout(150);
  assert.equal(await page.locator("#item-members .split-member").first().locator(".split-member__amount").innerText(), "Rp25.000");
  await page.locator("#item-members .split-member").first().locator("[data-item-check]").nth(1).check();
  await page.waitForTimeout(150);
  assert.equal(await page.locator("#item-members .split-member").first().locator(".split-member__amount").innerText(), "Rp35.000");
  await page.locator("#item-members .split-member").first().locator("[data-item-check]").nth(1).uncheck();
  await page.waitForTimeout(150);
  assert.equal(await page.locator("#item-members .split-member").first().locator(".split-member__amount").innerText(), "Rp25.000");
  await page.locator("#item-members .split-member").first().locator("[data-toggle-member]").click();
  await page.waitForTimeout(350);
  await page.locator("#item-members .split-member").first().locator("[data-toggle-member]").click();
  await page.waitForTimeout(350);
  assert.equal(await page.locator("#item-members .split-member").first().locator("[data-item-check]").nth(0).isChecked(), true);
  await page.locator("#item-members .split-member").first().locator('[data-qty-step="1"]').click();
  await page.waitForTimeout(150);
  assert.equal(await page.locator("#item-members .split-member").first().locator(".split-member__amount").innerText(), "Rp50.000");
  pass("Checkbox, dropdown, dan kuantitas item memperbarui nominal anggota real-time");
  await context.close();
}

// 4. Reminder action, notification, dedupe
{
  const { context, page } = await newPage();
  await login(page);
  await page.goto(`${base}/pages/payments/status.html?groupId=grp_kantor`, { waitUntil: "networkidle" });
  const url = page.url();
  await page.evaluate(() => window.scrollTo(0, 260));
  const initial = await page.evaluate(() => JSON.parse(localStorage.getItem("pyuk.db.v1")).data.notifications.filter((row) => row.type === "payment_reminder").length);
  await page.locator("[data-remind-member]").first().click();
  await page.waitForTimeout(300);
  assert.equal(page.url(), url);
  assert.match(await page.locator(".toast").last().innerText(), /Berhasil mengingatkan/i);
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem("pyuk.db.v1")).data.notifications.filter((row) => row.type === "payment_reminder").length);
  assert.equal(after, initial + 1);
  await page.locator("[data-remind-member]").first().click();
  await page.waitForTimeout(300);
  const again = await page.evaluate(() => JSON.parse(localStorage.getItem("pyuk.db.v1")).data.notifications.filter((row) => row.type === "payment_reminder").length);
  assert.equal(again, after);
  pass("Tombol Ingatkan tidak berpindah halaman, mengirim notifikasi, dan tidak duplikat");
  await context.close();
}

// 5. Payer verification, unauthorized access, and status page cleanup
{
  const { context, page } = await newPage();
  await login(page);
  await page.goto(`${base}/pages/payments/upload.html?bill=bil_0011`, { waitUntil: "networkidle" });
  await page.setInputFiles("#proof-input", "Icon-PatunganYuk.png");
  await page.waitForTimeout(400);
  await page.click("#upload-submit");
  await page.waitForURL("**/payments/confirm.html?payment=*", { timeout: 20000 });
  const paymentId = new URL(page.url()).searchParams.get("payment");

  await page.goto(`${base}/pages/payments/status.html?bill=bil_0002&payment=pay_e1_raka`, { waitUntil: "networkidle" });
  assert.equal((await page.locator("main").innerText()).includes("Lihat Detail Transfer"), false);
  pass("Payment Status tidak lagi menampilkan Lihat Detail Transfer");

  await logout(page);
  await login(page, "bima@demo.patunganyuk.id");
  await page.goto(`${base}/pages/payments/verify.html?payment=${paymentId}`, { waitUntil: "networkidle" });
  assert.equal(await page.locator("#approve-payment").count(), 1);
  await page.click("#approve-payment");
  await page.waitForSelector(".modal__panel");
  await page.click(".modal__panel .btn--primary");
  await page.waitForURL("**/payments/status.html?*", { timeout: 20000 });
  const bill = await page.evaluate(() => JSON.parse(localStorage.getItem("pyuk.db.v1")).data.expense_allocations.find((row) => row.id === "bil_0011"));
  assert.equal(bill.status, "verified");
  assert.equal(bill.paidAmount, 60153);

  await logout(page);
  await login(page, "sasa@demo.patunganyuk.id");
  await page.goto(`${base}/pages/payments/verify.html?payment=${paymentId}`, { waitUntil: "networkidle" });
  assert.match(await page.locator("#verify-content").innerText(), /Bukan penerima pembayaran/);
  pass("Penanggung dana dapat verifikasi; pengguna lain ditolak; status tagihan konsisten");
  await context.close();
}

// 6. Extra fee percentage/Rupiah modes and persistence
{
  const { context, page } = await newPage();
  await login(page);
  await page.goto(`${base}/pages/expenses/manual.html`, { waitUntil: "networkidle" });
  await page.fill("#expense-title", "QA Fee Modes");
  await page.fill('.item-row [data-field="name"]', "Paket Uji");
  await page.fill('.item-row [data-field="price"]', "200000");
  await page.selectOption('[data-fee-mode="tax"]', "percent");
  await page.fill('[data-fee-input="tax"]', "10");
  await page.waitForTimeout(150);
  assert.equal(await page.locator("#draft-total").innerText(), "Rp220.000");
  await page.selectOption('[data-fee-mode="tax"]', "amount");
  await page.fill('[data-fee-input="tax"]', "15000");
  await page.waitForTimeout(150);
  assert.equal(await page.locator("#draft-total").innerText(), "Rp215.000");
  await page.selectOption('[data-fee-mode="discount"]', "percent");
  await page.fill('[data-fee-input="discount"]', "5");
  await page.waitForTimeout(150);
  assert.equal(await page.locator("#draft-total").innerText(), "Rp205.000");
  await page.click("#draft-submit");
  await page.waitForURL("**/pages/expenses/select-group.html?expenseId=*", { timeout: 15000 });
  const totals = await page.evaluate(() => {
    const db = JSON.parse(localStorage.getItem("pyuk.db.v1"));
    const expense = db.data.expenses.find((row) => row.title === "QA Fee Modes");
    return { total: expense.totals.total, tax: expense.totals.tax, discount: expense.totals.discount, feeInputs: expense.adjustments.feeInputs };
  });
  assert.equal(totals.total, 205000);
  assert.equal(totals.tax, 15000);
  assert.equal(totals.discount, 10000);
  assert.equal(totals.feeInputs.tax.mode, "amount");
  pass("Biaya tambahan %/Rp akurat, tidak dobel, dan tersimpan ke draft");
  await context.close();
}

// 7. Cross-tab local synchronization
{
  const { context, page: a } = await newPage();
  await login(a);
  const b = await context.newPage();
  b.on("pageerror", (error) => errors.push(error.message));
  await b.goto(`${base}/pages/home/index.html`, { waitUntil: "networkidle" });
  const before = await b.locator("#group-list .home-group").count();
  await a.goto(`${base}/pages/groups/create.html`, { waitUntil: "networkidle" });
  await a.fill("#title", `Sync ${Date.now()}`);
  await a.click("#create-submit");
  await b.waitForTimeout(1300);
  const after = await b.locator("#group-list .home-group").count();
  assert.equal(after, before + 1);
  pass("Sinkronisasi antartab: grup baru muncul tanpa refresh");
  await context.close();
}

// 8. Transfer action spacing
{
  const { context, page } = await newPage();
  await login(page);
  await page.goto(`${base}/pages/payments/transfer.html?bill=bil_0008`, { waitUntil: "networkidle" });
  const first = await page.locator("#already-transfer").boundingBox();
  const second = await page.locator("a.btn--secondary").last().boundingBox();
  const gap = second.y - (first.y + first.height);
  assert.ok(gap >= 12, `gap ${gap}`);
  pass("Jarak tombol Detail Transfer konsisten", `${Math.round(gap)}px`);
  await context.close();
}

// 9. Empty history card and relative time auto-update
{
  const { context, page } = await newPage();
  await page.goto(`${base}/pages/auth/sign-up.html`, { waitUntil: "networkidle" });
  await page.fill("#name", "Empty QA");
  await page.fill("#email", `empty.qa.${Date.now()}@demo.patunganyuk.id`);
  await page.fill("#password", "demo123");
  await page.fill("#confirm-password", "demo123");
  await page.click("[data-submit]");
  await page.waitForURL("**/pages/home/index.html");
  await page.goto(`${base}/pages/payments/history.html`, { waitUntil: "networkidle" });
  const card = await page.locator(".history-empty").boundingBox();
  assert.ok(card.width > 300 && card.height > 150);
  pass("Empty state Riwayat memakai card proporsional");
  await context.close();
}

// 10. Relative timestamps auto-refresh
{
  const { context, page } = await newPage();
  await login(page);
  await page.goto(`${base}/pages/groups/create.html`, { waitUntil: "networkidle" });
  await page.fill("#title", "Fresh Timestamp");
  await page.click("#create-submit");
  await page.waitForURL("**/pages/groups/invitation.html?id=*");
  await page.goto(`${base}/pages/home/index.html`, { waitUntil: "networkidle" });
  await page.evaluate(() => {
    const node = document.createElement("time");
    node.id = "qa-relative";
    node.dataset.relativeTime = "";
    node.setAttribute("datetime", new Date(Date.now() - 1000).toISOString());
    document.body.appendChild(node);
  });
  await page.waitForTimeout(2400);
  assert.match(await page.locator("#qa-relative").textContent(), /detik|second/);
  pass("Relative time diperbarui otomatis tanpa refresh");
  await context.close();
}

// 11. Shared typography hierarchy
{
  const { context, page } = await newPage();
  await login(page);
  const homeName = await page.locator(".home-group__name").first().evaluate((node) => {
    const style = getComputedStyle(node);
    return { size: style.fontSize, weight: style.fontWeight };
  });
  await page.goto(`${base}/pages/groups/index.html`, { waitUntil: "networkidle" });
  const listName = await page.locator(".group-card__name").first().evaluate((node) => {
    const style = getComputedStyle(node);
    return { size: style.fontSize, weight: style.fontWeight };
  });
  assert.deepEqual(homeName, listName);
  const button = await page.locator(".btn--primary").first().evaluate((node) => {
    const style = getComputedStyle(node);
    return { size: style.fontSize, weight: style.fontWeight };
  });
  assert.equal(button.size, "16px");
  assert.equal(button.weight, "700");
  pass("Hierarki typography judul card dan tombol konsisten", `${homeName.size}/${homeName.weight}`);
  await context.close();
}

console.log("\nREVISION SUMMARY", JSON.stringify({ checks: results.length, errors }, null, 2));
await browser.close();
if (errors.length) process.exitCode = 1;
