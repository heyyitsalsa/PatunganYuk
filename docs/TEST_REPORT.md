# TEST REPORT — PatunganYuk

**Tanggal:** 7 Desember 2026
**Fase:** 01–15 (berjalan)
**Status keseluruhan:** ✅ Alur utama, revisi fungsional, sinkronisasi lokal antartab, smoke/E2E/aksesibilitas/PWA lulus; copy ID/EN halaman internal, uji install perangkat fisik, dan real-time lintas perangkat masih terbuka.

> Tidak ada klaim "lulus" untuk fitur yang belum ada. Laporan ini mencatat pemeriksaan yang benar-benar dijalankan. Riwayat rencana awal tetap dipertahankan di bagian bawah.

---

## 1. Pengujian yang benar-benar dijalankan

| # | Uji | Metode | Hasil | Bukti |
|---|---|---|---|---|
| T-01 | Workspace dapat dibaca | `Get-ChildItem` | ✅ Lulus | Berisi `Icon-PatunganYuk.png` |
| T-02 | Lokasi project | `Test-Path` | ✅ Lulus | `C:\Users\Salsa\PROJECT-Salsabilla\PatunganYuk` ada; path brief tidak ada |
| T-03 | Logo ada & valid | Buka PNG via System.Drawing | ✅ Lulus | 1307×945, alpha sudut 0, 67.600 byte |
| T-04 | Figma MCP terkonfigurasi | Baca `opencode.jsonc` | ✅ Lulus | Server `figma` remote |
| T-05 | Figma MCP terautentikasi | `opencode mcp list` | ✅ Lulus | `✓ figma connected` |
| T-06 | File Figma dapat dibaca | `create_session` + `get_metadata` | ✅ Lulus | File baru `v8g…`; 55 frame |
| T-07 | Tool Figma tersedia | Katalog sesi | ✅ Lulus | 51 tool Figma, termasuk `use_figma` |
| T-08 | Node.js tersedia | `node --version` | ✅ Lulus | v24.12.0 |
| T-09 | npm tersedia | `npm --version` | ✅ Lulus | 11.6.2 |

### 1.1 Phase 03 — unit test yang benar-benar dijalankan

**Perintah:** `npm test` (Node.js v24.12.0, `node --test tests/*.test.js`)

**Hasil:** ✅ **65 test lulus, 0 gagal** (durasi ±1,2 detik).

| File | Jumlah | Cakupan |
|---|---:|---|
| `tests/money.test.js` | 10 | Parsing/format IDR, rate, largest remainder, fuzz invariant, total & diskon |
| `tests/split-engine.test.js` | 12 | Contoh 115k, shared item, quantity, over-allocation, pajak/diskon proporsional, manual, payer |
| `tests/payment-engine.test.js` | 9 | Submit, bukti wajib, duplikat pending, approve, reject, resubmit, progress |
| `tests/db.test.js` | 7 | Seed sekali, persist, transaksi atomik, quota, korup, versi baru, reset |
| `tests/seed-integrity.test.js` | 11 | Referensi, total tagihan, item allocation, pembayaran, grup selesai, owner, rekening |
| `tests/integration-seed-db.test.js` | 5 | Seed nyata → DB → selector; dashboard Naya/Raka; progress grup; badge; reset |
| `tests/auth-service.test.js` | 11 | Sign in/up, session expiry, logout, demo switch, reset password, ubah bahasa |

Contoh output ringkas:

```text
ℹ tests 65
ℹ pass 65
ℹ fail 0
```

### 1.2 Phase 02/04/05 — E2E, aksesibilitas, responsive, PWA

**Perintah:**
```text
node scripts/qa-e2e.mjs
node scripts/qa-a11y.mjs
node scripts/qa-pwa.mjs
node scripts/qa-screenshot.mjs
```

| Area | Hasil | Bukti |
|---|---|---|
| Sign in salah password | ✅ | Error tampil, tidak masuk |
| Sign up → Beranda | ✅ | Akun baru masuk |
| Forgot → check email → reset → sign in | ✅ | Token demo valid |
| Bahasa ID/EN persist setelah refresh | ✅ | `html[lang]` + dictionary |
| Logout + confirmation modal | ✅ | Kembali ke landing |
| Card grup → sheet ringkasan | ✅ | Data grup nyata |
| Bell → notifikasi | ✅ | Badge & daftar |
| Buat grup dari Beranda | ✅ | Grup baru muncul |
| Reset data pengujian | ✅ | Seed kembali, login akun pengujian berhasil |
| Overflow 320–1920 | ✅ | 11 viewport, landing + home |
| Auth/styleguide overflow 320–1440 | ✅ | Tidak ada |
| axe-core serious/critical | ✅ **0** | Landing, auth (5), styleguide, home |
| Manifest PWA | ✅ | `PatunganYuk`, 3 ikon, standalone |
| Offline reload Beranda | ✅ | Data lokal tampil |
| Offline landing | ✅ | Cache shell |
| Console error | ✅ 0 | Semua tes |

**Screenshot QA:** `docs/qa/landing-390.png`, `landing-1440.png`, `sign-in-390.png`, `home-390.png`.

### 1.3 Visual audit & flow tests (5 Desember 2026)

| Uji | Perintah | Hasil |
|---|---|---|
| Semua route | `node scripts/qa-pages.mjs` | **32/32 route**, 0 console error, 0 overflow @440 |
| Manual expense → split → payer → detail | `node scripts/qa-flow-expense.mjs` | 3 tagihan, total 40.000 |
| Item-based split + shared/qty | `node scripts/qa-flow-item-split.mjs` | 2 item allocation, total 70.000 |
| Upload bukti → approve | `node scripts/qa-flow-payment.mjs` | bill `verified`, paid 100.000 |
| Profil → rekening → bahasa | `node scripts/qa-flow-profile.mjs` | nama, 3 rekening, language `en` |
| Auth & logout & reset | `node scripts/qa-e2e.mjs` | 10/10 lulus |
| axe seluruh halaman | `node scripts/qa-a11y-all.mjs` | **0 serious/critical** di 37 halaman (6 publik + 31 aplikasi) |
| PWA & offline | `node scripts/qa-pwa.mjs` | manifest valid, offline home + landing |
| Visual comparison | `docs/qa/compare/*.png` | **36 pasang** Figma vs implementasi |

Yang belum diuji: install prompt PWA pada perangkat fisik, QR dinamis, dan seluruh copy ID/EN halaman internal. Sinkronisasi yang diuji hanya lokal (antartab/origin yang sama); lintas perangkat memerlukan backend dan didokumentasikan di `docs/REALTIME_SYNC.md`.

### 1.4 Revisi UI/UX & sistem (6 Desember 2026)

| Uji | Perintah | Hasil |
|---|---|---|
| Unit test | `npm test` | **65/65 lulus** |
| E2E auth/navigasi/reset | `node scripts/qa-e2e.mjs` | **10/10 lulus**, 0 console error |
| Smoke route | `node scripts/qa-pages.mjs` | **32/32 route**, 0 console error, 0 overflow |
| Flow prototype & role | `npm run qa:prototype` | Manual/OCR → grup → split → payer, member ditolak, owner hanya saat lunas, data persist |
| Responsive | `npm run qa:responsive` | **10 viewport × 39 route + EN + modal/sheet → 0 kegagalan** |
| axe-core | `node scripts/qa-a11y-all.mjs` | **0 serious/critical** di 37 halaman |
| PWA/offline | `node scripts/qa-pwa.mjs` | manifest + offline Beranda/landing lulus |
| Flow expense/item/payment/profile | `node scripts/qa-flow-*.mjs` | Semua lulus |

Pemeriksaan UI demo: panel akun demo, chip password, reset data di Pengaturan, dan tombol simulasi OCR tidak lagi ada di UI pengguna (diverifikasi `qa:prototype`).

### 1.5 Fidelity pass lanjutan (5 Desember 2026)

| Uji | Perintah | Hasil |
|---|---|---|
| Unit test | `npm test` | **65/65 lulus** |
| Smoke seluruh route | `node scripts/qa-pages.mjs` | **32/32 route**, 0 console error, 0 overflow |
| axe seluruh halaman | `node scripts/qa-a11y-all.mjs` | **0 serious/critical** di 37 halaman (6 publik + 31 aplikasi) |
| PWA & offline | `node scripts/qa-pwa.mjs` | manifest, offline Beranda + landing lulus |
| Perbandingan visual | `npm run qa:compare` | **36 pasang** diregenerasi dari ekspor Figma lokal |
| Flow expense/payment/profile | `node scripts/qa-flow-*.mjs` | lulus (lihat 1.3) |

Perubahan yang diverifikasi ulang: Pilih Grup Tujuan, chevron topbar, hero Selesaikan Grup, viewfinder OCR, preview struk + Lihat foto, callout transfer, badge status anggota, ikon kategori tagihan, kartu grup Beranda, format tanggal Indonesia, Lupa Kata Sandi, Cek Email, Buat Grup, Verifikasi Pembayaran, Tambah Rekening.

Cek overflow tambahan: 31 route aplikasi + 6 halaman publik pada **320/390/768/1440** → **0 horizontal overflow**.

### 1.6 Revisi fungsional & sinkronisasi (7 Desember 2026)

| Uji | Perintah | Hasil |
|---|---|---|
| Unit test | `npm test` | **75/75 lulus** (time, fee, reminder, seed data-driven) |
| Revision E2E | `npm run qa:revision2` | **15/15 pemeriksaan lulus** |
| Foto grup | `npm run qa:group-photo` | **9/9 pemeriksaan lulus** |
| Prototype flow | `npm run qa:prototype` | lulus |
| Responsive | `npm run qa:responsive` | 10 viewport × 39 route → 0 kegagalan |
| Smoke route | `node scripts/qa-pages.mjs` | 32/32 route, 0 console error |
| E2E auth/nav/reset | `node scripts/qa-e2e.mjs` | 10/10 lulus |
| axe-core | `node scripts/qa-a11y-all.mjs` | 0 serious/critical di 37 halaman |
| PWA/offline | `node scripts/qa-pwa.mjs` | manifest + offline lulus |

Cakupan `qa:revision2`: foto profil lintas halaman + persist setelah login ulang,
Profil tanpa Back, Back aplikasi/browser/fallback, checkbox/qty item split,
reminder tanpa navigasi + notifikasi + dedupe, akses verifikasi payer vs non-payer,
penghapusan tombol Detail Transfer di status, biaya %/Rp dan persistensi,
sinkronisasi grup antartab, jarak tombol transfer, empty state Riwayat,
relative time otomatis, dan konsistensi typography.

Cakupan `qa:group-photo`: unggah foto saat membuat grup (data URL + media ID),
tampil di Beranda/daftar grup/Detail Grup, ganti foto dari sheet anggota
memperbarui Detail Grup dan tab Beranda tanpa refresh, persist setelah refresh
dan login ulang, serta aksi hanya terlihat untuk owner/admin (member biasa tidak).

---

## 2. Matriks pengujian yang direncanakan

### 2.1 Unit test (Node test runner) — Phase 08

| ID | Skenario | Ekspektasi |
|---|---|---|
| U-01 | `allocateProportional(100000,[1,1,1])` | `[33334,33333,33333]`, sum 100000 |
| U-02 | Bobot `[0,0,0]` | fallback rata, sum tepat |
| U-03 | Total 0 | semua 0 |
| U-04 | Satu anggota | seluruh total |
| U-05 | Qty Es Teh 3 @10k, 2+1 | 20k, 10k |
| U-06 | Over-alloc qty 4 dari 3 | error validasi |
| U-07 | Shared 25k dua anggota | 12.500 + 12.500 |
| U-08 | Shared 25k tiga anggota | sum 25.000; selisih ≤1 |
| U-09 | Mixed quantity + shared satu item | sum = lineTotal |
| U-10 | Pajak 10k, subtotal 50/30/20 | 5k/3k/2k |
| U-11 | Diskon 5k proporsional | sum diskon = 5k |
| U-12 | Diskon > total | ditolak |
| U-13 | Payer ikut konsumsi | payable payer = 0; piutang benar |
| U-14 | Manual sum ≠ total | ditolak |
| U-15 | Manual sum = total | diterima |
| U-16 | Submit → approve | allocation verified, progress naik sekali |
| U-17 | Double approve | ditolak, progress tidak dobel |
| U-18 | Reject tanpa alasan | ditolak |
| U-19 | Reject → resubmit | payment baru, histori tetap |
| U-20 | Group completion dengan 1 unpaid | ditolak |
| U-21 | Group completion semua verified | diterima |
| U-22 | Fuzz 1000 kasus acak | `sum(parts) === total`, tanpa negatif |

### 2.2 E2E (Playwright) — Phase 15

| ID | Alur |
|---|---|
| E-01 | Landing → Sign Up → Home → refresh tetap login |
| E-02 | Guard: buka `/pages/home/index.html` tanpa sesi → sign-in |
| E-03 | Buat grup → undang user → login invitee → terima |
| E-04 | Buat expense manual 4 item → split rata → simpan |
| E-05 | OCR sukses → koreksi → split item → simpan |
| E-06 | OCR gagal → fallback manual |
| E-07 | Item split: accordion buka/tutup → pilih item → qty → shared → total cocok |
| E-08 | Validasi: qty over-stock, item belum dialokasi, selisih total |
| E-09 | Payer pilih Raka → cek payable Naya/Sasa, Raka 0 |
| E-10 | Bayar → upload bukti → pending |
| E-11 | Login penerima → setujui → progress berubah → notifikasi |
| E-12 | Tolak dengan alasan → login pengirim → unggah ulang → setujui |
| E-13 | Coba edit expense setelah verified → diblokir |
| E-14 | Selesaikan grup dengan tagihan belum lunas → checklist gagal |
| E-15 | Lunasi semua → selesaikan → pindah filter selesai |
| E-16 | Logout → login akun lain → data per user benar |
| E-17 | Ganti bahasa ID/EN → refresh tetap |
| E-18 | Tambah/edit/hapus rekening + primary |
| E-19 | Reset data → konfirmasi → seed kembali |
| E-20 | Offline: muat ulang halaman yang sudah di-cache |
| E-21 | Deep link ke entity tidak ada → not-found |
| E-22 | Logout → halaman terproteksi tidak bisa dibuka |

### 2.3 Responsive

Viewport wajib: **320, 360, 375, 390, 414, 440, 768, 1024, 1280, 1440, 1920**.

Checklist setiap halaman:
- [ ] Tidak ada horizontal scroll (`scrollWidth <= clientWidth`).
- [ ] Tidak ada teks terpotong.
- [ ] Bottom nav tidak menutupi konten.
- [ ] Modal/sheet dalam viewport.
- [ ] Nominal tidak overflow.
- [ ] Tombol ≥44px.
- [ ] Safe area iOS.

### 2.4 Aksesibilitas

- [ ] Keyboard-only: semua aksi dapat dilakukan.
- [ ] Focus visible di semua elemen.
- [ ] Modal focus trap + Esc.
- [ ] Accordion `aria-expanded`.
- [ ] Form label & error terhubung.
- [ ] Kontras AA.
- [ ] `prefers-reduced-motion`.
- [ ] Alt text pada semua gambar bukti/struk.
- [ ] Heading hierarchy.

### 2.5 PWA

- [ ] Manifest valid (name, short_name, icons 192/512, start_url, display standalone, theme/background).
- [ ] Service worker terdaftar tanpa error.
- [ ] Offline setelah load pertama.
- [ ] Cache versioning & update.
- [ ] Install prompt Android/desktop.
- [ ] iOS add to home screen.
- [ ] Data tidak kembali ke seed setelah SW update.

### 2.6 Performa

- [ ] Tidak ada console error/warning.
- [ ] Tidak ada listener ganda.
- [ ] Object URL di-revoke.
- [ ] Tidak render ulang seluruh list untuk perubahan kecil.
- [ ] Asset ≤ ukuran wajar; gambar dikompres.
- [ ] Lighthouse mobile: Performance ≥ 85 (target), Accessibility ≥ 90, PWA installable.

---

## 3. Visual comparison (belum dilakukan)

Tidak dapat dilakukan karena Figma tidak dapat diakses. Rencana:

1. Ekspor frame kunci ke `docs/figma-export/`.
2. Screenshot implementasi pada 390×844 dan 1440×900.
3. Bandingkan berdampingan: layout, spacing, warna, tipografi, ikon.
4. Catat deviasi disengaja + alasan di `IMPLEMENTATION_PROGRESS.md`.

---

## 4. Bug log

| ID | Deskripsi | Severity | Status |
|---|---|---|---|
| B-01 | Figma MCP belum terautentikasi | Blocker | Selesai |
| B-02 | Path brief berbeda dari workspace | Info | Selesai (pakai path aktual) |
| B-03 | File Figma lama view-only | Blocker | Selesai (file baru) |
| B-04 | Teks sekunder gagal kontras AA | Serius | Selesai (token digelapkan) |
| B-05 | Badge pending gagal kontras AA | Serius | Selesai (`#8A4F08`) |
| B-06 | Overflow styleguide 320/390 | Sedang | Selesai (`cluster` wrap) |
| B-07 | Group scroller mulai di x=0 | Ringan | Selesai (margin/padding) |
| B-08 | SW registration error saat diblokir | Ringan | Selesai (guard registration) |
| B-09 | Teks paragraf di card berwarna mewarisi warna global | Serius | Selesai (warna eksplisit) |
| B-10 | Detail/list styles tidak terbawa ke halaman payment | Serius | Selesai (shared components.css) |
| B-11 | Sticky action menutupi konten | Sedang | Selesai (aksi in-flow pada layar utama) |
| B-12 | Item allocation tidak tersimpan saat finalisasi split | Kritis | Selesai (persist `item_allocations`) |
| B-13 | Group hero terlalu tinggi dari Figma | Sedang | Selesai (identity inline) |
| B-14 | OCR capture bukan viewfinder Figma | Sedang | Selesai (viewfinder + shutter) |
| B-15 | Status grup menggandakan anggota | Sedang | Selesai (agregasi per member) |
| B-16 | FAQ default tertutup | Ringan | Selesai (item pertama dibuka) |
| B-17 | Notification action terpotong | Ringan | Selesai (ikon 42px) |

---

## 5. Kesimpulan

- Audit Figma selesai: 55 frame, token nyata, prototype flow.
- Seluruh alur utama sudah diimplementasikan: auth, grup, expense/OCR, split (equal/manual/item/shared), pembayaran/verifikasi, notifikasi, riwayat, profil/rekening.
- 32 route lulus smoke test tanpa console error/overflow; 34 perbandingan visual tersimpan.
- 75 unit test + 10 E2E + 5 flow test + prototype + revision (15 checks) + axe 0 serious/critical + PWA offline lulus.
- **Belum selesai**: copy ID/EN halaman internal, install PWA di perangkat fisik, QR dinamis, regresi visual final untuk sisa selisih spacing. Jangan menyatakan aplikasi 100% final.
- Test report akan diperbarui setiap phase dengan hasil eksekusi nyata.
