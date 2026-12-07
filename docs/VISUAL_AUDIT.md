# VISUAL AUDIT — PatunganYuk

**Tanggal:** 7 Desember 2026
**Sumber desain:** Figma `PatunganYuk` (`v8gZd55KqtnuRx5BEoAHzV`)
**Viewport acuan:** 440 × 956 (frame Figma)
**Status:** ✅ Audit & implementasi visual selesai untuk seluruh route utama; fidelity pass lanjutan 5 Desember 2026 menutup selisih struktural utama. Beberapa varian state masih digabung ke layar induk.

---

## 1. Metode

1. Seluruh **55 frame** Figma diekspor ke `docs/figma-export/` oleh user.
2. Figma MCP dipakai read-only untuk:
   - inventaris frame (`frames.json`),
   - token warna/typography/radius/shadow (`design-tokens.json`),
   - screenshot langsung (`docs/figma-export/screens/`),
   - verifikasi struktur komponen.
3. Setiap halaman website dibuka via Playwright pada **440×956**, screenshot disimpan di `docs/qa/pages/`.
4. Dibuat **34 gambar berdampingan** Figma vs implementasi di `docs/qa/compare/`.
5. Perbedaan diperbaiki di CSS/HTML/JS, lalu screenshot diambil ulang.
6. Fungsi diuji ulang: create group, manual expense → split → payer, item split, upload → verify payment, profile edit, bank account, settings.

**Catatan keterbatasan:** Figma Starter plan sempat mencapai MCP tool-call limit di tengah audit. Semua frame sudah diekspor lokal, dan token/frame inventory disimpan lokal, sehingga audit visual tetap dapat dilanjutkan dari gambar. Ekstraksi per-text-node untuk seluruh frame tidak disimpan sebagai satu JSON karena output cap; ringkasan token dan frame tersimpan di `docs/figma-export/*.json` dan `SPECS.md`.

---

## 2. Ringkasan hasil

| Metrik | Nilai |
|---|---:|
| Frame Figma | **55** |
| Route implementasi | **32** |
| Screenshot implementasi | **38** |
| Side-by-side comparison | **36** |
| Route tanpa console error | **32/32** |
| Route tanpa horizontal overflow @440 | **32/32** |
| axe serious/critical | **0** di 37 halaman |
| Flow E2E | manual expense, item split, payment verify, auth, reset, profile |

---

## 3. Perbedaan yang ditemukan & perbaikan

| # | Temuan | Perbaikan |
|---|---|---|
| 1 | `<p>` di dalam card berwarna mewarisi warna teks global, sehingga nominal di hero ungu/hijau tampak gelap | Warna eksplisit untuk hero/total/summary (`#fff`) |
| 2 | Style `.detail-card`, `.detail-row`, `.split-member-row` hanya ada di expenses.css, tidak terbawa ke halaman payment | Dipindahkan ke `components.css` (shared) |
| 3 | Tombol aksi fixed menutupi isi halaman | Aksi dipindahkan ke alur halaman pada manual, detail, split, payer, upload, complete, OCR review |
| 4 | Progress bar group card tidak terlihat | `display:block` pada track + fill |
| 5 | Group hero Figma menaruh ikon di samping nama; implementasi menaruhnya di atas | Hero diubah menjadi identity row (ikon + teks) dan tinggi dikurangi |
| 6 | Card “Tagihan Saya” teks bertumpuk | `display:block` untuk amount/note/link |
| 7 | Badge “Paling cepat” melebar penuh | `align-self:flex-start` |
| 8 | Teks judul/deskripsi pada card pilihan expense menyatu | `display:block` pada title/text |
| 9 | Nominal total bar manual/split gelap di atas hijau | Warna putih eksplisit |
| 10 | Ringkasan tagihan ungu kehilangan ikon dompet | Ikon dekoratif ditambahkan |
| 11 | Filter tagihan terpotong di 440px | Ukuran/padding tab dikurangi |
| 12 | Status grup menampilkan anggota duplikat (satu per pengeluaran) | Agregasi per anggota + status gabungan |
| 13 | Aksi “Tandai semua” di notifikasi terpotong | Diganti tombol ikon 42px |
| 14 | Warna card rekening utama gelap | Teks putih eksplisit |
| 15 | Tanggal lahir kosong di Edit Profil | Seed user dilengkapi `birthDate` |
| 16 | FAQ Figma membuka satu item; implementasi semua tertutup | Item terakhir dibuka default + `aria-expanded` |
| 17 | Item split tidak tersimpan sebagai `item_allocations` | Persistensi item allocation ditambahkan di payer save |
| 18 | OCR capture berupa form upload, bukan kamera Figma | Layout diubah ke viewfinder + corner brackets + shutter/gallery/flash |
| 19 | OCR review memakai banner warning | Diubah ke success state “Struk berhasil dibaca!” + 96% |
| 20 | Profil belum punya topbar seperti frame | Topbar “Profil” + back ditambahkan |
| 21 | Bottom nav masih membuka sheet, bukan halaman | Home nav diarahkan ke halaman grup/tagihan/profil/notifikasi |
| 22 | Belum ada langkah “Pilih Grup Tujuan” | Halaman `expenses/select-group.html` ditambahkan; FAB tanpa grup diarahkan ke sana |
| 23 | Bukti pembayaran seed tidak punya file | Fallback kartu bukti transfer berbasis HTML/CSS (bukan screenshot) |
| 24 | Teks status/anggota di halaman pembayaran menyatu | Shared list/detail styles |
| 25 | Pilih Grup Tujuan hanya berupa daftar kartu tanpa alur pemilihan | Halaman disusun ulang: info card, radio grup, ringkasan, CTA disabled/enabled |
| 26 | Back button memakai kotak putih/shadow, Figma memakai chevron polos | Override topbar, hero grup, dan OCR menjadi chevron transparan |
| 27 | Selesaikan Grup tidak menampilkan hero card grup | Hero card ikon + nama + deskripsi ditambahkan |
| 28 | Viewfinder OCR terlalu lebar dan pendek | Lebar 304px, tinggi maksimum 650px, corner bracket disesuaikan |
| 29 | Hasil Pembacaan tidak menampilkan foto struk | Preview + tombol “Lihat foto”; fallback ilustrasi struk demo |
| 30 | Callout peringatan transfer tertutup tombol fixed | Tombol dipindah ke alur halaman; callout terlihat |
| 31 | Status anggota pembayaran hanya teks status | Badge status + tanggal bayar + dot status pada ringkasan |
| 32 | Semua tagihan memakai ikon struk | Ikon kategori per pengeluaran |
| 33 | Kartu grup Beranda menampilkan persentase di kanan nominal | Baris Total + nominal disamakan dengan Figma |
| 34 | Tanggal native tampil `12/08/1998` | Overlay tanggal Indonesia panjang + date picker tetap berfungsi |
| 35 | Halaman Lupa Kata Sandi tanpa hero card | Card “Tenang, bisa diatur.” + ikon kunci ditambahkan |
| 36 | Cek Email tidak menampilkan email, callout, dan dua aksi | Layout disusun ulang sesuai frame; reset demo tetap tersedia |
| 37 | Gutter form auth terlalu lebar | Padding auth disesuaikan ke 36px |
| 38 | Baris placeholder anggota tidak ada di Buat Grup | Baris “Nama anggota” interaktif ditambahkan |
| 39 | Semua ikon pengeluaran hijau | Warna kategori sesuai Figma |
| 40 | Toggle bahasa di semua halaman auth | Dihapus dari auth; tetap di landing dan Pengaturan |
| 41 | Verifikasi pembayaran tanpa tombol “Lihat penuh” | Tombol overlay + pratinjau bukti ditambahkan |
| 42 | Label verifikasi hanya nama pengirim | Ditambah “Pembayaran dari” dan “Untuk …” |
| 43 | Landing menampilkan logo, toggle bahasa, dan catatan teknis | Dihapus; badge dibuat uppercase, CTA tanpa ikon, spacing hero disesuaikan |
| 44 | Halaman Sign In menampilkan panel “Akun demo” dan chip password | Dihapus; login lewat form biasa |
| 45 | Pengaturan menampilkan reset data demo | Dihapus dari UI; dipindah ke utilitas dev tanpa tautan navigasi |
| 46 | Tombol simulasi OCR tampil di kamera | Dihapus dari UI; kegagalan hanya untuk pengujian via `?demoFail=1` |
| 47 | Bottom nav/FAB desktop tidak sejajar dengan app frame | Max-width disamakan pada 1440–1920 |
| 48 | Bottom nav menutupi field saat keyboard virtual | Bottom nav/sticky/FAB disembunyikan saat keyboard aktif |
| 49 | Halaman Profil masih menampilkan tombol Back | Back dihapus; subhalaman mempertahankan Back |
| 50 | Foto profil hanya muncul di sebagian halaman | Avatar memakai satu sumber `avatarDataUrl`/cache di semua komponen |
| 51 | Biaya tambahan hanya nominal | Kontrol `%`/`Rp` + hasil perhitungan per baris |
| 52 | Empty state Riwayat terlalu kecil | Card penuh dengan padding/tinggi proporsional |
| 53 | Tombol Detail Transfer terlalu rapat | Stack gap 16px |
| 54 | Label/metadata memakai px tidak konsisten | Skala typography semantik diterapkan lintas komponen |
| 55 | “Ingatkan” adalah tautan keluar halaman | Tombol di tempat + toast + notifikasi + dedupe |

---

## 4. Status per halaman

Legenda: **✅ verified** = sudah dibandingkan side-by-side; **🟡 close** = struktur/warna/komponen sesuai, teks/angka dummy berbeda; **🔁 variant** = state digabung ke layar induk.

### Auth & landing

| Figma | Implementasi | Status |
|---|---|---|
| Landing Page | `index.html` | ✅ (logo/toggle bahasa/catatan teknis dihapus) |
| SignIn | `pages/auth/sign-in.html` | ✅ |
| SignUp | `pages/auth/sign-up.html` | ✅ |
| Forgot Password | `pages/auth/forgot-password.html` | ✅ |
| Cek Email | `pages/auth/check-email.html` | ✅ |
| Loading Start/End/Final | splash overlay | 🔁 |
| Reset Password (enhancement) | `pages/auth/reset-password.html` | ✅ |

### Home & groups

| Figma | Implementasi | Status |
|---|---|---|
| Beranda | `pages/home/index.html` | ✅ (dipertahankan) |
| Grup Patungan ×2 | `pages/groups/index.html` | ✅ |
| Create Group | `pages/groups/create.html` | ✅ (avatar & baris anggota dirapikan) |
| Tampilan Grup | `pages/groups/detail.html` | ✅ |
| Group Invitation | `pages/groups/invitation.html` | ✅ |
| Undangan grup | `pages/groups/invitations.html` | ✅ |
| Selesaikan Grup Belum/Sudah Lunas | `pages/groups/complete.html` | ✅ |
| Pilih Group Tujuan | `pages/expenses/select-group.html` | ✅ |
| POV - Anggota | group detail role-aware | 🔁 |

### Expenses & split

| Figma | Implementasi | Status |
|---|---|---|
| Tambah Pengeluaran | `pages/expenses/add.html` | ✅ |
| Catat Manual | `pages/expenses/manual.html` | ✅ |
| Foto Struk | `pages/expenses/ocr-capture.html` | ✅ (dirombak) |
| Hasil Pembacaan | `pages/expenses/ocr-review.html` | ✅ |
| Detail Pengeluaran ×2 | `pages/expenses/detail.html` | ✅ |
| Atur Pembagian Bagi Rata | `pages/split-bill/setup.html` | ✅ |
| Atur Pembagian Nominal Khusus ×2 | `pages/split-bill/setup.html?mode=custom/item` | ✅ + enhancement item |
| Pilih Penanggung Dana | `pages/split-bill/payer.html` | ✅ |

### Payments

| Figma | Implementasi | Status |
|---|---|---|
| Daftar Tagihan | `pages/payments/index.html` | ✅ |
| Detail Transfer | `pages/payments/transfer.html` | ✅ |
| Kirim Bukti | `pages/payments/upload.html` | ✅ |
| Konfirmasi Bukti | `pages/payments/confirm.html` | ✅ |
| Halaman Ulang Upload | `pages/payments/upload.html` (rejected state) | ✅ |
| Status Pembayaran | `pages/payments/status.html?groupId=` | ✅ |
| Verifikasi Pembayaran | `pages/payments/verify.html` | ✅ |
| Pembayaran disetujui | `pages/payments/status.html?payment=` | 🟡 close |
| Riwayat | `pages/payments/history.html` | ✅ |
| Simulasi Lunas / Sudah Lunas | complete group + status | 🔁 |

### Profile & notifications

| Figma | Implementasi | Status |
|---|---|---|
| Notifikasi | `pages/notifications/index.html` | ✅ |
| Halaman Profil | `pages/profile/index.html` | ✅ |
| Edit Profil | `pages/profile/edit.html` | ✅ |
| Kelola Rekening | `pages/profile/bank-accounts.html` | ✅ |
| Tambah/Edit Rekening | `pages/profile/bank-account-form.html` | ✅ |
| Pengaturan Notif | `pages/profile/settings.html` | ✅ |
| Ubah Kata Sandi | `pages/profile/change-password.html` | ✅ |
| Bantuan FAQ | `pages/profile/faq.html` | ✅ |
| Privasi & Keamanan | `pages/profile/privacy.html` | ✅ |
| Empty/Error states | integrated | 🔁 |

---

## 5. Perbandingan visual

Semua gambar ada di `docs/qa/compare/` (diregenerasi 6 Desember 2026 dari ekspor Figma lokal melalui `npm run qa:compare`; 36 pasang):

`landing`, `sign-in`, `sign-up`, `forgot-password`, `home`, `groups`, `groups-create`, `groups-detail`, `groups-invitation`, `groups-complete`, `expense-select-group`, `expense-add`, `expense-manual`, `expense-ocr`, `expense-ocr-review`, `expense-detail`, `split-equal`, `split-payer`, `payments`, `payment-transfer`, `payment-upload`, `payment-confirm`, `payment-status`, `payment-verify`, `payment-history`, `notifications`, `profile`, `profile-edit`, `bank-accounts`, `bank-form`, `settings`, `change-password`, `faq`, `privacy`.

Screenshot implementasi: `docs/qa/pages/`.

**Catatan:** tidak ada skor pixel-diff otomatis karena teks/nominal dummy (nama grup, jumlah anggota, nominal, status) sengaja berbeda dari Figma. Perbandingan dilakukan pada layout, hierarki, spacing, warna, radius, tipografi, komponen, dan posisi elemen.

---

## 6. Residual differences (disengaja / diketahui)

1. **Data dummy** mengubah teks dan nominal; bukan deviasi desain.
2. **ID/EN**: landing & auth lengkap. Halaman internal baru masih Bahasa Indonesia; infrastruktur i18n tersedia, perlu perluasan copy di Phase 13.
3. **Figma variants** (loading, empty, error, POV, simulation) tidak semuanya menjadi route terpisah; diimplementasikan sebagai state di halaman induk.
4. **Nominal Khusus item-based** adalah enhancement brief, bukan frame Figma. Card anggota mengikuti gaya Figma, dengan accordion/checkbox/qty/shared.
5. **Static QR** pada halaman undangan memakai QR demo `patunganyuk.id/g/BL24-NAYA`; tautan teks dinamis. QR dinamis per grup memerlukan generator QR tambahan.
6. Beberapa selisih spacing 2–10px masih ada pada form panjang (mis. margin Figma 25–30px vs 20px global).
7. **Sticky vs in-flow**: aksi utama sudah dipindah ke alur halaman pada layar yang dibandingkan; halaman Buat Grup tetap memakai bottom action sesuai frame.
8. **Daftar Tagihan** memakai filter status (Semua/Belum Bayar/Menunggu/Ditolak/Lunas) sebagai enhancement fungsional; Figma hanya menampilkan legend status. Filter dipertahankan agar daftar panjang tetap dapat dipersempit.
9. **Data dummy** tetap menghasilkan jumlah anggota, nominal, dan status yang berbeda dari frame; bukan deviasi layout.

---

## 7. Verifikasi akhir

| Uji | Hasil |
|---|---|
| `npm test` | 75/75 lulus |
| `scripts/qa-pages.mjs` | 32/32 route, 0 console error, 0 overflow |
| `scripts/qa-flow-expense.mjs` | manual → split → payer → detail, 3 tagihan, total 40.000 |
| `scripts/qa-flow-item-split.mjs` | item-based, 2 item allocation, total 70.000 |
| `scripts/qa-flow-payment.mjs` | upload → approve → bill verified |
| `scripts/qa-flow-profile.mjs` | edit profil, tambah rekening, bahasa |
| `scripts/qa-a11y-all.mjs` | 37 halaman, 0 serious/critical |
| `scripts/qa-pwa.mjs` | manifest, offline Beranda, offline landing |
| `npm run qa:compare` | 36 pasang Figma vs implementasi, regenerasi lokal tanpa MCP |
| `npm run qa:responsive` | 10 viewport × 39 route, EN, modal/sheet → 0 overflow |
| `npm run qa:prototype` | flow prototype, role owner/member, data persist, bahasa |

---

## 8. Kesimpulan

Route utama PatunganYuk sudah diimplementasikan dan diaudit terhadap frame Figma pada viewport 440×956, dengan perbaikan layout, warna, tipografi, komponen, navigasi, dan state. Landing Page dan Beranda dipertahankan. Seluruh fungsi utama yang diuji berjalan tanpa console error. Deviasi yang tersisa didokumentasikan di atas dan tidak mengubah konsep desain.
