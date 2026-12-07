# IMPLEMENTATION PROGRESS — PatunganYuk

**Terakhir diperbarui:** 7 Desember 2026
**Phase aktif:** revisi sinkronisasi lokal, foto profil, navigasi, item split, reminder, biaya %/Rp, timestamp, dan typography selesai; berikutnya i18n internal & validasi lintas perangkat/backend
**Aplikasi dapat dijalankan:** ✅ (`npm run serve` → `http://localhost:5173`)

> **Update Figma:** file `v8gZd55KqtnuRx5BEoAHzV` diaudit: **55 frame, 4.292 node, 135 prototype link**. Seluruh frame diekspor ke `docs/figma-export/`; audit visual & perbaikan halaman tercatat di `VISUAL_AUDIT.md`.

### 1C. Revisi UI/UX & sistem (6 Desember 2026)

**Sumber flow:** Figma MCP read-only, 137 reaction / 135 prototype link. Hasil disimpan di `docs/figma-export/prototype-links.txt` agar tidak membaca ulang.

- **Alur prototype:** Tambah Pengeluaran → Catat Manual/Foto Struk → Pilih Grup Tujuan → Atur Pembagian → Pilih Penanggung Dana → Detail Grup. Draft tanpa grup kini didukung; grup ditetapkan setelah detail pengeluaran diisi.
- **Data antarhalaman:** `assignDraftGroup()` memindahkan draft + item ke grup tujuan dan mereset draft split lama; split/payer memakai grup hasil pilihan.
- **Navigasi kembali:** select-group kembali ke input manual/OCR; split kembali ke halaman sebelumnya; change-password kembali ke Privasi; payer kembali ke Atur Pembagian.
- **Landing:** logo, toggle bahasa, dan catatan teknis dihapus; layout/badge/CTA dirapikan; bahasa dipindah ke Pengaturan Profil.
- **Hak akses grup:** tombol Selesaikan Grup hanya untuk owner; halaman complete memvalidasi role + checklist ulang di JavaScript; admin/member diarahkan kembali. Undang anggota hanya owner/admin (UI + guard JS).
- **Pembersihan UI demo:** panel akun demo, chip password, reset data di Pengaturan, dan tombol simulasi OCR dihapus dari UI pengguna. Reset pengujian dipindah ke `pages/dev/reset-data.html` (tidak ditautkan).
- **Dokumentasi data:** `docs/DUMMY_DATA.md` memuat akun, grup, anggota, pengeluaran, rekening, status pembayaran, skenario, dan reset.
- **Responsive:** audit 10 viewport (320–1920) untuk 6 halaman publik + 33 route aplikasi (39 total), termasuk EN, modal/sheet, dan bottom nav; 0 overflow. Bottom nav/FAB diselaraskan di desktop; bottom nav disembunyikan saat keyboard virtual aktif.
- **Verifikasi:** `qa:prototype` 7 skenario lulus, `qa:responsive` 0 kegagalan, 65 unit test, 10 E2E, axe 0 serious/critical, PWA offline lulus.

---

### 1D. Revisi fungsional, sinkronisasi & UI (7 Desember 2026)

**Akar masalah utama**

- Foto profil hanya dirender ulang di halaman Profil/Edit; komponen lain memakai inisial dan tidak membaca media yang sama.
- Back memakai `history.back()` tanpa konteks, sehingga alur Tambah → Manual → Back bisa membuat loop.
- Checkbox item sudah mengubah state, tetapi tidak ada regression test yang menjaga nominal kartu; dropdown memakai animasi sehingga perlu verifikasi state.
- “Ingatkan semua” masih berupa tautan keluar halaman; belum ada service notifikasi pengingat.
- Verifikasi bergantung pada `payment.toUserId`; belum memvalidasi ulang terhadap `expense.payerUserId`.
- Data disimpan per halaman tanpa event/broadcast, sehingga tab lain tidak ikut berubah.
- Relative time dibulatkan ke menit; belum ada detik dan timer adaptif.
- Biaya tambahan hanya nominal; belum ada mode persen.
- Beberapa label/metadata memakai ukuran raw px yang berbeda; empty state Riwayat memakai state polos tanpa card.

**Perbaikan**

- **Foto profil:** `avatarDataUrl` kecil disimpan di user, avatar dirender dari satu sumber (`user.avatarDataUrl` → cache media → inisial), dipakai di Beranda, Profil, grup, anggota, split, payment, undangan. Event `pyuk:avatar-changed` + sinkronisasi data memperbarui komponen.
- **Foto grup:** `avatarDataUrl` grup disimpan bersama `avatarMediaId`, dirender dari satu sumber (`group.avatarDataUrl` → cache media → ikon) di Beranda, daftar grup, Detail Grup, Selesaikan Grup, dan pemilih grup. Aksi ganti foto tersedia di sheet anggota untuk owner/admin; perubahan langsung tersinkron antartab, bertahan setelah refresh/login. Tile foto memakai `position:absolute + object-fit:cover` agar tidak terpotong/overflow.
- **Profil:** tombol Back dihapus dari topbar Profil; subhalaman tetap memiliki Back.
- **Navigasi:** modul `js/core/navigation.js` menyimpan route stack per tab, mendukung browser back/forward, fallback per halaman, dan tidak membuat loop. Topbar Back memakai modul ini.
- **Item split:** diversifikasi dropdown/checkbox/qty/shared tetap memakai engine yang sama; regression test membuktikan nominal kartu berubah real-time dan pilihan tidak hilang saat dropdown ditutup.
- **Ingatkan:** service `reminders.js` membuat notifikasi ke anggota berutang (unpaid/rejected), activity, dedupe 10 menit, toast tanpa navigasi, dan mempertahankan scroll.
- **Verifikasi:** halaman verifikasi memvalidasi `payment.toUserId`, `bill.payerUserId`, dan `expense.payerUserId`; pengguna lain ditolak.
- **Payment Status:** tombol “Lihat Detail Transfer” dihapus; reminder per anggota/tombol semua ditambahkan.
- **Sinkronisasi lokal:** Database memancarkan event; `app-data` memakai BroadcastChannel + storage event + visibility/focus; halaman utama re-render tanpa refresh. Batas lintas perangkat didokumentasikan di `docs/REALTIME_SYNC.md`.
- **Timestamp:** `js/utils/time.js` menampilkan detik/menit/jam/hari, ID/EN, satu timer adaptif; dipakai di aktivitas, notifikasi, riwayat, detail grup.
- **Biaya tambahan:** mode `%`/`Rp` untuk pajak, service/ongkir, diskon, tip, lainnya; konversi mode mempertahankan nilai; hasil disimpan di `feeInputs`.
- **Spacing & typography:** tombol Detail Transfer memakai `.stack` gap 16; skala typography semantik diterapkan; empty state Riwayat menjadi card proporsional.
- **Responsive:** audit ulang 10 viewport; 0 overflow setelah perubahan.

**Verifikasi baru**

- `npm test` → 75/75 lulus (74 sebelumnya + 10 test baru; beberapa test seed dibuat data-driven).
- `npm run qa:revision2` → 15 pemeriksaan lulus (foto, Back, item, reminder, verifikasi, fee, sync, spacing, empty state, timestamp, typography).
- `npm run qa:group-photo` → 9 pemeriksaan lulus (simpan, tampil di Beranda/daftar/detail, ganti tanpa refresh + sinkron antartab, persist setelah refresh/login, gating owner/admin vs member).
- `qa:prototype`, `qa:responsive`, `qa:pages`, `qa:e2e`, `qa-a11y-all`, `qa:pwa` → lulus, 0 console error.

---

## 1. Ringkasan status

| Phase | Nama | Status | Catatan |
|---|---|---|---|
| 01 | Figma Audit & Project Planning | ✅ **Selesai** | 55 frame diaudit, token & flow terdokumentasi |
| 02 | Initialization & Design System | ✅ **Selesai** | CSS token, komponen, styleguide, landing, ikon/font, responsive |
| 03 | Dummy Data & Storage | ✅ **Core selesai** | Schema, 14 seed, DB, media, split/payment engine, **75 unit test** |
| 04 | Landing & Auth | ✅ **Selesai (UI + logic)** | Landing tanpa logo/toggle, sign in/up, forgot/check/reset, session guard, login form biasa |
| 05 | Dashboard & Navigation | ✅ **Selesai** | Beranda data nyata, bottom nav ke halaman nyata, notifikasi/riwayat/profil |
| 06 | Group Management | ✅ **Selesai** | Daftar, create, detail, undangan, terima/tolak, selesai, pilih grup |
| 07 | Expense & OCR | ✅ **Selesai** | Manual, item, biaya, OCR simulation, review, detail |
| 08 | Split Bill Engine | ✅ **Selesai** | Equal, manual, item-based, qty, shared, validasi, payer |
| 09 | Payment Management | ✅ **Selesai** | Tagihan, transfer, upload bukti, konfirmasi |
| 10 | Payment Verification | ✅ **Selesai** | Approve/reject, alasan, resubmit, progress |
| 11 | Notification & History | ✅ **Selesai** | Notifikasi penuh, badge, riwayat expenses |
| 12 | Profile & Bank Accounts | ✅ **Selesai** | Profil, edit, bank CRUD, settings, password, FAQ, privacy |
| 13 | UX & Error Handling | 🟡 **Sebagian** | Modal/toast/empty/error/a11y selesai; perluasan ID/EN halaman internal pending |
| 14 | Responsive & PWA | 🟡 **Sebagian** | 10 viewport (320–1920), keyboard insets, modal/sheet, offline lulus; install prompt perangkat fisik belum diuji |
| 15 | Final Testing & Optimization | 🟡 **Sebagian** | 75 unit, E2E/prototype/revision/responsive/a11y/PWA lulus; Lighthouse, perangkat fisik, dan backend real-time lintas perangkat pending |

### 1A. Visual audit & perbaikan (5 Desember 2026)

- 55 frame Figma diekspor lokal; 36 perbandingan side-by-side di `docs/qa/compare/`.
- Route yang diuji: **32**; tidak ada console error; tidak ada horizontal overflow pada 440px.
- Perbaikan utama: warna teks di card berwarna, shared detail/list styles, sticky action, group hero, progress bar, OCR viewfinder, OCR success state, payment summary, filter tagihan, agregasi status anggota, item allocation persistence, profil topbar, FAQ open state, notifikasi action.
- axe-core: **0 serious/critical** pada 37 halaman (6 publik + 31 aplikasi).
- Laporan lengkap: `VISUAL_AUDIT.md`.

### 1B. Visual fidelity pass lanjutan (5 Desember 2026)

Perbandingan lokal dibuat ulang dari 36 pasang frame (`docs/qa/compare/`, regenerasi via `npm run qa:compare`, tanpa memanggil Figma MCP). Perbaikan yang diselesaikan:

- **Pilih Grup Tujuan** disusun ulang mengikuti frame: info card, daftar grup dengan radio, ringkasan pengeluaran, dan CTA disabled sampai grup dipilih.
- **Topbar back button** diubah menjadi chevron polos tanpa kotak/shadow, sesuai seluruh frame Figma (termasuk hero grup dan layar OCR).
- **Selesaikan Grup**: hero card grup (ikon, nama, deskripsi) ditambahkan; nilai statistik memakai warna ink yang benar.
- **Foto Struk**: lebar viewfinder dibatasi 304px, tinggi dan corner bracket disesuaikan dengan frame; footer tetap memuat aksi simulasi.
- **Hasil Pembacaan**: thumbnail struk + tombol “Lihat foto” ditambahkan; bila media belum ada, dipakai ilustrasi `assets/images/receipt-demo.svg`.
- **Detail Transfer**: callout peringatan transfer kini terlihat dan dua tombol aksi dipindah ke alur halaman (tidak lagi menutupi konten).
- **Status Pembayaran**: status anggota memakai badge dan tanggal, ditambah dot status pada kartu ringkasan.
- **Daftar Tagihan**: ikon kategori pengeluaran (makan, belanja, transport, dll.) menggantikan ikon struk generik.
- **Beranda**: baris “Total + nominal” pada kartu grup disamakan dengan Figma (persentase lunas tetap tersedia di daftar grup).
- **Buat Grup**: ukuran avatar grup, tinggi baris anggota, dan label peran dirapikan.
- **Tanggal**: field tanggal native menampilkan format Indonesia panjang (“12 Agustus 1998”) tanpa kehilangan date picker.
- **Lupa Kata Sandi**: hero card “Tenang, bisa diatur.” + ikon kunci, label “Alamat email terdaftar”, judul topbar kiri.
- **Cek Email**: topbar “Cek emailmu”, judul “Tautan sudah terkirim!”, callout sukses, dua aksi; toggle bahasa redundan di halaman auth dihapus.
- **Gutter auth** disempitkan ke 36px agar lebar field mendekati frame Figma.
- **Buat Grup**: baris placeholder “Nama anggota” yang dapat diklik untuk membuka sheet anggota.
- **Warna kategori** ikon pengeluaran/tagihan (makan, belanja, menginap, transport, aktivitas) sesuai Figma.
- **Verifikasi Pembayaran**: label “Pembayaran dari” dan “Untuk …” pada kartu pengirim, plus tombol “Lihat penuh” untuk membuka bukti di overlay.
- **Tambah Rekening**: kontrol “Jadikan rekening utama” memakai chip ungu seperti Figma.
- Regresi: 32/32 route tanpa console error/overflow pada 440px; cek overflow 320/390/768/1440 untuk 31 route aplikasi + 6 halaman publik = **0 overflow**; 75 unit test lulus; axe **0 serious/critical**; PWA offline lulus.
- File baru: `scripts/qa-compare.mjs` (komposisi Figma vs implementasi dari ekspor lokal), `js/utils/date-field.js`, `assets/images/receipt-demo.svg`.

---

## 2. Phase 01 — detail

### Selesai

- [x] Inspeksi workspace; menemukan `Icon-PatunganYuk.png` (1307×945, RGBA transparan, 67.600 byte).
- [x] Menemukan perbedaan path: brief `C:\PROJECT-Salsabilla\PatunganYuK`, aktual `C:\Users\Salsa\PROJECT-Salsabilla\PatunganYuk`. Digunakan path aktual.
- [x] Memeriksa konfigurasi Figma MCP (`https://mcp.figma.com/mcp`).
- [x] Membuktikan status MCP: `⚠ figma needs authentication`; 0 resource; 0 tool Figma.
- [x] Menyusun `FIGMA_AUDIT.md` dengan bukti dan checklist audit ulang.
- [x] Menyusun screen mapping provisional (43 layar/state, ditandai UNVERIFIED).
- [x] Menyusun design system provisional; palet diukur dari logo + analisis kontras.
- [x] Menyusun data schema v1 (15 koleksi, invariant, IndexedDB, migrasi, reset, seed plan).
- [x] Menyusun business logic lengkap: uang integer, largest remainder, equal, item-based, shared, quantity, adjustments, payer, state machine, permission, completion, test plan.
- [x] Menyusun user flow dan UX enhancement.
- [x] Menyusun rencana deployment, PWA, dan test report (belum ada eksekusi).
- [x] Menyusun roadmap 15 phase dengan exit criteria.

### Audit final (setelah akses file baru)

- [x] 55 frame top-level dibaca.
- [x] 4.292 node dianalisis.
- [x] Token warna, typography, spacing, radius, shadow diekstrak.
- [x] 19 tipe instance komponen diinventarisasi.
- [x] 135 prototype reaction dipetakan.
- [x] Landing illustration diekspor ke `assets/images/landing-hero.svg`.
- [x] Screenshot referensi disimpan di `docs/figma-export/screens/`.
- [x] Screen mapping diperbarui dengan frame ID nyata.

### Bukti eksekusi

| Perintah | Output |
|---|---|
| `opencode mcp list` | `✓ figma connected` |
| File key final | `v8gZd55KqtnuRx5BEoAHzV` |
| `create_session` | `sessionId` berhasil |
| `get_metadata` (page) | 55 frame top-level |
| `use_figma` token audit | 4.292 node, font Plus Jakarta Sans/Fredoka One, 135 prototype |
| Screenshot | 11 layar kunci di `docs/figma-export/screens/` |

---

## 2A. Phase 02 — Design System (selesai)

### Deliverable

| Area | File | Status |
|---|---|---|
| Reset & token | `css/reset.css`, `css/variables.css` | ✅ token Figma |
| Font lokal | `css/fonts.css` + `assets/fonts/*.woff2` | ✅ Plus Jakarta Sans + Fredoka One |
| Global & komponen | `css/global.css`, `css/components.css`, `css/responsive.css` | ✅ |
| Landing | `index.html`, `css/pages/landing.css`, `js/pages/landing.js` | ✅ |
| Auth UI | `css/pages/auth.css`, 5 halaman auth | ✅ |
| Beranda | `pages/home/index.html`, `css/pages/home.css`, `js/pages/home.js` | ✅ preview |
| Styleguide | `pages/dev/styleguide.html` + CSS/JS | ✅ |
| Ikon PWA & favicon | `assets/icons/*` (192/512/maskable/apple/favicon) | ✅ dari logo asli |
| Manifest & service worker | `manifest.webmanifest`, `service-worker.js`, `offline.html` | ✅ offline shell |
| Shell & overlay | `js/components/shell.js`, `modal.js`, `sheet.js`, `toast.js`, `accordion.js` | ✅ |

### Verifikasi Phase 02

- Styleguide menampilkan token, tipografi, tombol, form, kartu, badge, state, accordion, split-bill preview.
- Tidak ada horizontal overflow pada 320–1920 untuk landing, auth, home, styleguide.
- axe-core: **0 serious/critical** di landing, sign-in, sign-up, forgot, check-email, styleguide, home.
- PWA manifest valid dan offline reload Beranda berhasil.

---

## 2B. Phase 04/05 — Auth UI + Beranda preview

| Fitur | Status |
|---|---|
| Sign In + akun pengujian (form biasa) | ✅ |
| Sign Up | ✅ |
| Forgot password + Check email + Reset password | ✅ |
| Show/hide password | ✅ |
| Session guard | ✅ |
| Logout + confirmation modal | ✅ |
| Bahasa ID/EN persist setelah refresh | ✅ |
| Beranda: sapaan, total, bell, badge, grup, aktivitas | ✅ data seed |
| Bottom nav | ✅ (Beranda/Grup/Tambah/Riwayat/Profil) |
| Sheet ringkasan grup, notifikasi, riwayat, profil | ✅ |
| Buat grup dari Beranda | ✅ (owner tunggal) |
| Modul pengeluaran/OCR/split UI | ⏳ Phase 07–08 |
| Halaman grup/pembayaran/profil lengkap | ⏳ Phase 06/09/12 |

Catatan: tombol “Tambah” saat ini menampilkan status modul Phase 07 secara transparan; bukan fitur final. ID/EN sudah lengkap untuk landing & auth; string Beranda/sheet masih ID dan masuk backlog Phase 13.

---

## 2C. Phase 03 + auth logic — core selesai

### Deliverable

| Area | File | Status |
|---|---|---|
| Uang & pembulatan | `js/utils/money.js` | ✅ |
| Split engine (equal/custom/item/shared/qty/pajak/payer) | `js/services/split-engine.js` | ✅ |
| Payment state machine | `js/services/payment-engine.js` | ✅ |
| Selector dashboard, tagihan, progress | `js/services/selectors.js` | ✅ |
| Database LocalStorage | `js/core/db.js` | ✅ |
| Session lokal | `js/core/session.js` | ✅ |
| Auth simulasi (sign in/up, reset, switch demo) | `js/services/auth-service.js` | ✅ |
| IndexedDB media | `js/core/media.js` | ✅ |
| Seed loader | `js/core/seed.js` | ✅ |
| Seed JSON | `data/*.json` | ✅ 14 file |
| Generator seed | `scripts/generate-seed.mjs` | ✅ |
| Unit test | `tests/*.test.js` | ✅ 75/75 lulus |

### Isi seed

- 5 user: Naya, Raka, Sasa, Bima, Dewi.
- 3 grup: 2 aktif + 1 selesai.
- 11 membership, 2 undangan pending.
- 6 pengeluaran: item-based, equal, custom, OCR, draft.
- 18 item, 13 item allocation, 17 tagihan.
- 10 pembayaran: pending, verified, rejected.
- 6 rekening, 13 notifikasi, 15 aktivitas.
- Skenario uji: Naya sebagai kreditor, Raka sebagai debitur pending/ditolak, Sasa shared item, Bima payer, Dewi lunas.

### Verifikasi

```text
npm test
ℹ tests 65
ℹ pass 65
ℹ fail 0
```

### Belum termasuk Phase 03

- UI untuk mengelola data (masih Phase 04+).
- Seeding file gambar demo ke IndexedDB (baru ID media di seed).
- Migrasi skema >1 (kerangka sudah ada).
- E2E dan visual test.

---

## 3. Keputusan teknis (decision log)

| ID | Keputusan | Alasan | Status |
|---|---|---|---|
| AD-01 | MPA, bukan SPA | Refresh/deep link aman di static host | Diterima |
| AD-02 | Satu envelope DB di LocalStorage | Transaksi atomik | Diterima |
| AD-03 | IndexedDB untuk media | Kuota & performa | Diterima |
| AD-04 | Integer rupiah + largest remainder | Akurasi | Diterima |
| AD-05 | `item_allocations` eksplisit (quantity/shared block) | Cegah double count | Diterima |
| AD-06 | Bill = `expense_allocations`, payment terpisah | Histori & verifikasi jelas | Diterima |
| AD-07 | Auth simulasi + guard | Tanpa backend | Diterima |
| AD-08 | i18n dictionary | ID/EN konsisten | Diterima |
| AD-09 | SW tidak menyentuh data transaksi | Cegah rollback data | Diterima |
| AD-10 | Komponen vanilla reusable | Tanpa framework | Diterima |
| AD-11 | Payer allocation langsung `verified`, payable 0 | Tidak muncul sebagai tagihan | Diterima |
| AD-12 | Edit expense dikunci saat ada payment pending/verified | Konsistensi transaksi | Diterima |

---

## 4. Riwayat blocker

### B-01 — Figma OAuth (SELESAI)

- `opencode mcp list` → `✓ figma connected`.
- File lama `Hm8…` view-only; user memberikan file baru `v8gZd55KqtnuRx5BEoAHzV` yang dapat diakses.
- Audit selesai; tidak ada blocker akses.

### B-02 — Path project di brief berbeda (SELESAI)

- Brief: `C:\PROJECT-Salsabilla\PatunganYuK`.
- Aktual: `C:\Users\Salsa\PROJECT-Salsabilla\PatunganYuk`.
- Aksi: dikonfirmasi memakai path aktual (satu-satunya workspace yang ada). Tidak membuat folder baru.

### B-03 — File Figma view-only (SELESAI)

- File baru dapat dibaca dan diaudit; 55 frame berhasil diekstrak.
- Screenshot dan token tersimpan lokal.

---

## 5. File yang dibuat

```text
README.md
docs/PROJECT_PLAN.md
docs/FIGMA_AUDIT.md
docs/FIGMA_SCREEN_MAPPING.md
docs/DESIGN_SYSTEM.md
docs/DATA_SCHEMA.md
docs/BUSINESS_LOGIC.md
docs/USER_FLOW.md
docs/UX_ENHANCEMENTS.md
docs/IMPLEMENTATION_PROGRESS.md
docs/TEST_REPORT.md
docs/DEPLOYMENT.md
docs/PHASE_01_REPORT.md
```

Tidak ada file Figma yang diubah.

### File Phase 03

```text
package.json
scripts/generate-seed.mjs
data/*.json                         (14 file seed)
js/utils/money.js
js/utils/id.js
js/utils/date.js
js/utils/validation.js
js/core/db.js
js/core/session.js
js/core/seed.js
js/core/media.js
js/services/split-engine.js
js/services/payment-engine.js
js/services/selectors.js
js/services/auth-service.js
tests/money.test.js
tests/split-engine.test.js
tests/payment-engine.test.js
tests/db.test.js
tests/seed-integrity.test.js
tests/integration-seed-db.test.js
tests/auth-service.test.js
```

### File UI Phase 02/04/05

```text
index.html
offline.html
manifest.webmanifest
service-worker.js
css/fonts.css
css/reset.css
css/variables.css
css/global.css
css/components.css
css/responsive.css
css/pages/landing.css
css/pages/auth.css
css/pages/home.css
css/pages/styleguide.css
css/pages/offline.css
js/app.js
js/components/icons.js
js/components/toast.js
js/components/modal.js
js/components/sheet.js
js/components/accordion.js
js/components/shell.js
js/core/i18n.js
js/pages/landing.js
js/pages/auth.js
js/pages/home.js
js/pages/styleguide.js
pages/auth/sign-in.html
pages/auth/sign-up.html
pages/auth/forgot-password.html
pages/auth/check-email.html
pages/auth/reset-password.html
pages/home/index.html
pages/dev/styleguide.html
assets/fonts/*.woff2
assets/icons/*.png
assets/images/landing-hero.svg
scripts/qa-*.mjs
```

### File revisi 6 Desember 2026

```text
docs/DUMMY_DATA.md
docs/figma-export/prototype-links.txt
docs/REALTIME_SYNC.md
pages/dev/reset-data.html
scripts/qa-flow-prototype.mjs
scripts/qa-responsive.mjs
scripts/qa-revision2.mjs
js/core/navigation.js
js/core/avatar.js
js/core/avatar-cache.js
js/services/expense-fees.js
js/services/reminders.js
js/utils/time.js
```

Tidak ada file Figma yang diubah.

---

## 6. Langkah berikutnya

### Phase 13 — bahasa & copy

1. Perluas dictionary ID/EN ke halaman internal (grup, expense, split, payment, profil).
2. Audit copy untuk konsistensi istilah: penanggung dana, tagihan, bukti, selesai.
3. Pastikan `lang` attribute dan format tanggal/mata uang mengikuti bahasa.

### Phase 14 — PWA final

1. Uji install prompt Android/desktop + Add to Home Screen iOS pada HTTPS.
2. Lighthouse mobile: performance, accessibility, PWA.
3. Verifikasi cache update tidak mengembalikan data transaksi.
4. Ganti QR demo statis dengan QR dinamis per grup bila diperlukan.

### Phase 15 — regresi final

1. Jalankan seluruh unit, flow, E2E, axe, PWA, dan visual comparison sekali lagi.
2. Periksa seluruh route pada 320/390/440/768/1024/1440.
3. Perbaiki sisa selisih spacing kecil dan state Figma yang belum menjadi route terpisah.
4. Perbarui `TEST_REPORT.md` dan `VISUAL_AUDIT.md`.

### Catatan saat ini

- Fidelity pass visual (36 perbandingan lokal) sudah selesai untuk route utama. Sisa pekerjaan bukan layout: perluasan ID/EN halaman internal, uji install PWA di perangkat fisik, QR dinamis, beberapa varian state Figma yang masih menyatu di layar induk, dan migrasi backend bila real-time lintas perangkat dibutuhkan (`docs/REALTIME_SYNC.md`).
- Service worker memakai `v0.5.1` dengan **150 aset** precache; naikkan versi setiap deploy.
- Beberapa varian Figma (loading, empty/error, POV, simulation) masih berupa state di layar induk, bukan route terpisah.
- ID/EN halaman internal belum lengkap; lihat `VISUAL_AUDIT.md` §6.

---

## 7. Changelog

| Tanggal | Perubahan |
|---|---|
| 2026-12-05 | Phase 01: dokumentasi awal, audit Figma terblokir, schema & business logic v1 |
| 2026-12-05 | Figma OAuth berhasil; file terdeteksi view-only; audit tetap 0 frame |
| 2026-12-05 | Phase 03 core: seed 14 file, DB, media, split/payment engine, auth service, 75 unit test lulus |
| 2026-12-05 | Figma baru `v8g…` diaudit: 55 frame, 4.292 node, token final |
| 2026-12-05 | Phase 02 selesai: CSS token, komponen, styleguide, landing, font/ikon, PWA shell |
| 2026-12-05 | Auth UI + Beranda preview: 10 E2E, axe 0 serious/critical, offline PWA lulus |
| 2026-12-05 | Grup, expense manual/OCR, split engine UI, pembayaran/verifikasi, notifikasi, profil lengkap |
| 2026-12-05 | Visual audit 55 frame: 34 side-by-side, 32 route tanpa overflow/console error, a11y 0 serious/critical |
| 2026-12-05 | Perbaikan warna card, shared styles, sticky action, OCR viewfinder, item allocation persistence, profil topbar |
| 2026-12-05 | Fidelity pass lanjutan: Pilih Grup Tujuan, chevron topbar, hero selesaikan grup, preview struk OCR, callout transfer, badge status anggota, ikon kategori tagihan, format tanggal Indonesia |
| 2026-12-05 | Pass kedua: Lupa Kata Sandi & Cek Email sesuai frame, gutter auth, placeholder anggota, warna kategori, chip rekening utama, zoom bukti, i18n auth diperbarui |
| 2026-12-06 | Revisi prototype: flow pengeluaran → grup → split → payer, landing tanpa logo/bahasa, hak akses owner, UI demo dihapus, DUMMY_DATA, responsive 10 viewport |
| 2026-12-07 | Sinkronisasi foto profil, Back terpusat, item split, reminder, verifikasi payer, payment status, BroadcastChannel, timestamp detik, biaya %/Rp, typography, empty state Riwayat |
