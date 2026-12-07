/**
 * Regenerate Figma vs implementation side-by-side comparisons.
 * Uses only local Figma exports in docs/figma-export (no Figma MCP calls).
 * Requires the local static server on http://127.0.0.1:5173.
 */
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fullDir = path.join(root, "docs", "qa", "full");
const compareDir = path.join(root, "docs", "qa", "compare");
fs.mkdirSync(fullDir, { recursive: true });
fs.mkdirSync(compareDir, { recursive: true });
const base = process.env.BASE_URL ?? "http://127.0.0.1:5173";
const figmaBase = `${base}/docs/figma-export/`;

const pairs = [
  ["landing", "/index.html", "Landing Page.png"],
  ["sign-in", "/pages/auth/sign-in.html", "SignIn.png"],
  ["sign-up", "/pages/auth/sign-up.html", "SignUp.png"],
  ["forgot-password", "/pages/auth/forgot-password.html", "Forgot Password.png"],
  ["check-email", "/pages/auth/check-email.html", "Cek Email.png"],
  ["home", "/pages/home/index.html", "Beranda.png"],
  ["groups", "/pages/groups/index.html", "Grup Patungan.png"],
  ["groups-create", "/pages/groups/create.html", "Create Group.png"],
  ["groups-detail", "/pages/groups/detail.html?id=grp_kantor", "Tampilan Grup.png"],
  ["groups-invitation", "/pages/groups/invitation.html?id=grp_kantor", "Group Invitation.png"],
  ["groups-complete", "/pages/groups/complete.html?id=grp_kantor", "Selesaikan Grup - Belum Lunas.png"],
  ["expense-select-group", "/pages/expenses/select-group.html", "Pilih Group Tujuan.png"],
  ["expense-add", "/pages/expenses/add.html?groupId=grp_kantor", "Tambah Pengeluaran.png"],
  ["expense-manual", "/pages/expenses/manual.html?groupId=grp_kantor", "Catat Manual.png"],
  ["expense-ocr", "/pages/expenses/ocr-capture.html?groupId=grp_kantor", "Foto Struk.png"],
  ["expense-ocr-review", "/pages/expenses/ocr-review.html?id=exp_draft", "Hasil Pembacaan.png"],
  ["expense-detail", "/pages/expenses/detail.html?id=exp_makan_malam", "Detail Pengeluaran.png"],
  ["split-equal", "/pages/split-bill/setup.html?expenseId=exp_draft", "Atur Pembagian - Bagi rata.png"],
  ["split-manual", "/pages/split-bill/setup.html?expenseId=exp_draft&mode=custom", "Atur Pembagian - Nominal Khusus.png"],
  ["split-payer", "/pages/split-bill/payer.html?expenseId=exp_draft", "Pilih penanggung dana.png"],
  ["payments", "/pages/payments/index.html", "Daftar Tagihan.png"],
  ["payment-transfer", "/pages/payments/transfer.html?bill=bil_0008", "Detail Transfer.png"],
  ["payment-upload", "/pages/payments/upload.html?bill=bil_0008", "Kirim Bukti Pembayaran.png"],
  ["payment-confirm", "/pages/payments/confirm.html?payment=pay_e1_raka", "Konfirmasi bukti Trasnfer.png"],
  ["payment-status", "/pages/payments/status.html?groupId=grp_kantor", "Status Pembayaran.png"],
  ["payment-verify", "/pages/payments/verify.html?payment=pay_e1_raka", "POV Anggogta - Verifikasi Pembayaran.png"],
  ["payment-history", "/pages/payments/history.html", "Riwayat Pembayaran.png"],
  ["notifications", "/pages/notifications/index.html", "Notifikasi.png"],
  ["profile", "/pages/profile/index.html", "Halaman Profil.png"],
  ["profile-edit", "/pages/profile/edit.html", "Edit Profil.png"],
  ["bank-accounts", "/pages/profile/bank-accounts.html", "Kelola Rekening.png"],
  ["bank-form", "/pages/profile/bank-account-form.html", "Tambah Rekening.png"],
  ["settings", "/pages/profile/settings.html", "Pengaturan Notif.png"],
  ["change-password", "/pages/profile/change-password.html", "Ubah Kata Sandi.png"],
  ["faq", "/pages/profile/faq.html", "Bantuan FAQ.png"],
  ["privacy", "/pages/profile/privacy.html", "Privasi Dan Keamanan.png"],
];

const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const PUBLIC_LABELS = new Set(["landing", "sign-in", "sign-up", "forgot-password", "check-email"]);

async function capture(page, label, route) {
  await page.goto(`${base}${route}`, { waitUntil: "networkidle" });
  if (label === "landing") {
    await page.waitForSelector("#splash", { state: "detached", timeout: 5000 }).catch(() => {});
  }
  await page.waitForTimeout(500);
  if (label === "check-email") {
    await page.evaluate(() => {
      sessionStorage.setItem("pyuk.resetEmail", "naya@demo.patunganyuk.id");
      sessionStorage.setItem("pyuk.resetToken", "demo-reset-token");
    });
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForTimeout(300);
  }
  if (label === "split-manual") {
    await page.click('[data-method="custom"]');
    await page.waitForTimeout(250);
    await page.click('[data-custom-mode="manual"]');
    await page.waitForTimeout(250);
  }
  await page.screenshot({ path: path.join(fullDir, `${label}.png`), fullPage: true });
}

// Public pages need a clean session; signed-in visitors are redirected away from auth.
const publicContext = await browser.newContext({ viewport: { width: 440, height: 956 }, serviceWorkers: "block" });
const publicPage = await publicContext.newPage();
for (const [label, route] of pairs) {
  if (!PUBLIC_LABELS.has(label)) continue;
  try {
    await capture(publicPage, label, route);
  } catch (error) {
    console.log(`FAIL capture ${label}: ${error.message}`);
  }
}
await publicContext.close();

const context = await browser.newContext({ viewport: { width: 440, height: 956 }, serviceWorkers: "block" });
const page = await context.newPage();
await page.goto(`${base}/pages/auth/sign-in.html`, { waitUntil: "networkidle" });
await page.fill("#email", "naya@demo.patunganyuk.id");
  await page.fill("#password", "demo123");
  await page.click("[data-submit]");
await page.waitForURL("**/pages/home/index.html");

for (const [label, route] of pairs) {
  if (PUBLIC_LABELS.has(label)) continue;
  try {
    await capture(page, label, route);
  } catch (error) {
    console.log(`FAIL capture ${label}: ${error.message}`);
  }
}

const composer = await context.newPage();
for (const [label, , figma] of pairs) {
  const implPath = path.join(fullDir, `${label}.png`);
  if (!fs.existsSync(implPath)) continue;
  const figmaUrl = figmaBase + encodeURIComponent(figma);
  const html = `<!doctype html><html><head><style>
    body{margin:0;font:12px/1.4 Arial,sans-serif;background:#e9ecef;color:#333}
    .row{display:flex;gap:8px;align-items:flex-start;padding:8px}
    figure{margin:0;background:#fff}
    figcaption{padding:6px 8px;font-weight:bold;letter-spacing:.04em;background:#f8f9fa;border-bottom:1px solid #dee2e6}
    img{display:block;width:440px;height:auto}
  </style></head><body><div class="row">
    <figure><figcaption>FIGMA</figcaption><img src="${figmaUrl}"></figure>
    <figure><figcaption>IMPLEMENTASI</figcaption><img src="${base}/docs/qa/full/${label}.png"></figure>
  </div></body></html>`;
  await composer.setViewportSize({ width: 912, height: 956 });
  await composer.setContent(html, { waitUntil: "networkidle" });
  await composer.waitForTimeout(150);
  await composer.screenshot({ path: path.join(compareDir, `${label}.png`), fullPage: true });
  console.log(`OK ${label}`);
}

await browser.close();
