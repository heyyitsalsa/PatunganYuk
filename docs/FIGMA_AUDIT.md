# FIGMA AUDIT — PatunganYuk

**Tanggal audit:** 5 Desember 2026
**File:** `PatunganYuk`
**File key:** `v8gZd55KqtnuRx5BEoAHzV`
**Akses:** read-only via Figma MCP (tidak ada perubahan pada file)
**Status:** ✅ **Audit selesai**

| Metrik | Nilai |
|---|---|
| Page | 1 (`Page 1`) |
| Frame top-level | **55** |
| Total node | **4.292** |
| Text node | **1.203** |
| Instance komponen | **101** |
| Prototype reaction | **135** |
| Image fill | **3** |
| Gradient fill | **17** |

> Audit dilakukan dengan `get_metadata`, `use_figma` (read-only), `get_screenshot`, dan ekstraksi token. Semua frame di bawah adalah frame nyata dari file, bukan asumsi.

---

## 1. Inventaris 55 screen

### 1.1 Onboarding & autentikasi

| ID | Nama frame | Ukuran | Catatan |
|---|---|---|---|
| `1:1398` | Loading - Start | 440×956 | Satu-satunya COMPONENT lokal |
| `1:1354` | Loading - End | 440×956 | Setelah timeout → Final |
| `1:1376` | Loading - Final | 440×956 | Setelah timeout → Landing |
| `1:1058` | Landing Page | 440×956 | Hero ilustrasi + CTA |
| `1:932` | SignUp | 440×956 | Form nama/email/telepon/password |
| `1:983` | SignIn | 440×956 | Email/password + Google (simulasi) |
| `1:1037` | Forgot Password | 440×956 | Input email |
| `1:1115` | Cek Email | 440×956 | Konfirmasi kirim email |

### 1.2 Beranda & grup

| ID | Nama frame | Ukuran | Catatan |
|---|---|---|---|
| `1:1140` | Beranda | 440×956 | Hero gradient, grup aktif, aktivitas |
| `1:1291` | Create Group | 440×956 | Form + pilih anggota |
| `1:1941` | Tampilan Grup | 440×1167 | Hero ungu, anggota, tagihan saya, pengeluaran |
| `1:2624` | Grup Patungan | 440×956 | Daftar grup (varian 1) |
| `1:3753` | Grup Patungan | 440×956 | Daftar grup (varian 2) |
| `1:1420` | Group Invitation | 440×956 | Undangan grup |
| `1:2430` | Pilih Group Tujuan | 440×956 | Pilih grup saat tambah pengeluaran |
| `1:2117` | Selesaikan Grup - Belum Lunas | 440×956 | Checklist gagal |
| `1:2213` | Selesaikan Grup - Sudah Lunas | 440×956 | Konfirmasi selesai |

### 1.3 Pengeluaran & split bill

| ID | Nama frame | Ukuran | Catatan |
|---|---|---|---|
| `1:1552` | Tambah Pengeluaran | 440×956 | Pilih manual vs foto struk |
| `1:1614` | Foto Struk | 440×956 | Kamera/upload, background gelap |
| `1:1648` | Hasil Pembacaan | 440×956 | Review OCR |
| `1:1771` | Catat Manual | 440×956 | Form item & biaya |
| `1:398` | Detail Pengeluaran | 440×1360 | Detail lengkap + pembagian |
| `1:566` | Detail Pengeluaran | 440×956 | Varian status pembayaran |
| `1:870` | Pilih penanggung dana | 440×956 | Pilih payer + rekening |
| `1:2497` | Atur Pembagian - Bagi rata | 440×956 | Equal split |
| `1:2700` | Atur Pembagian - Nominal Khusus | 440×956 | Nominal manual (collapsed) |
| `1:2833` | Atur Pembagian - Nominal Khusus | 440×1000 | Nominal manual (expanded) |

### 1.4 Pembayaran & verifikasi

| ID | Nama frame | Ukuran | Catatan |
|---|---|---|---|
| `1:3341` | Daftar Tagihan | 440×1136 | Ringkasan + filter status |
| `1:3527` | Detail Transfer | 440×1320 | Rekening, salin nominal, CTA |
| `1:3604` | Kirim Bukti Pembayaran | 440×1104 | Upload bukti |
| `1:3664` | Konfirmasi bukti Transfer | 440×956 | Konfirmasi kirim |
| `1:3710` | Halaman Ulang Upload Bukti | 440×956 | Alur ditolak |
| `1:3104` | Status Pembayaran | 440×956 | Timeline status |
| `1:3228` | POV Anggota - Verifikasi Pembayaran | 440×956 | Approve/reject |
| `1:3299` | POV Anggota - Pembayaran disetujui | 440×956 | Success |
| `1:270` | Riwayat Pembayaran | 440×956 | Filter + ringkasan bulan |
| `1:140` | Simulasi Lunas | 440×1537 | Semua tagihan lunas |
| `1:2968` | Simulasi Sudah Lunas | 440×1636 | Rekap kontribusi |

### 1.5 Profil & pengaturan

| ID | Nama frame | Ukuran | Catatan |
|---|---|---|---|
| `1:697` | Halaman Profil | 440×956 | Statistik + menu |
| `1:3812` | Edit Profil | 440×956 | Form profil |
| `1:1864` | Kelola Rekening | 440×956 | Daftar rekening |
| `1:2300` | Tambah Rekening | 440×956 | Form rekening |
| `1:2336` | Edit Rekening | 440×956 | Edit rekening |
| `1:3859` | Pengaturan Notif | 440×956 | Toggle notifikasi |
| `1:3939` | Ubah Kata Sandi | 440×956 | Form password |
| `1:3979` | Bantuan FAQ | 440×956 | Accordion |
| `1:4060` | Privasi Dan Keamanan | 440×956 | Informasi |
| `1:813` | Notifikasi | 440×956 | Baru + sebelumnya |

### 1.6 State kosong & error

| ID | Nama frame | Ukuran |
|---|---|---|
| `1:4112` | Empty State — Belum Ada Grup | 440×956 |
| `1:4120` | Empty State — Belum Ada Pengeluaran | 440×956 |
| `1:4127` | Empty State — Pencarian Grup | 440×956 |
| `1:4134` | Error State — OCR Gagal | 440×956 |
| `1:4141` | Error State — Nominal Tidak Sesuai | 440×956 |
| `1:4153` | Error State — Alasan Penolakan | 440×956 |
| `1:2372` | POV - Anggota | 440×956 |

---

## 2. Design tokens (terukur)

### 2.1 Warna

| Token yang dipakai | Hex | Peran |
|---|---|---|
| `primary-700` | `#087C4C` | Tombol primary, link, nav aktif |
| `primary-600` | `#0B8151` / `#10784D` | Teks nominal sukses, ikon |
| `primary-500` | `#16A36A` | Aksen, ikon, badge, progress |
| `primary-50` | `#E5F5EC` / `#E7F6EF` | Tombol secondary, tint |
| `ink-900` | `#20352B` | Teks utama |
| `ink-500` | `#718078` | Teks sekunder |
| `ink-600` | `#596D62` / `#75877D` | Teks muted/placeholder |
| `border` | `#E6EDE9` | Border input/card |
| `surface` | `#FFFFFF` | Card, topbar, nav |
| `surface-muted` | `#F7FAF8` / `#F8FDFA` | Background section |
| `purple-500` | `#8B70E8` | Hero grup, aksen sekunder |
| `purple-900` | `#46296F` / `#5B2F75` | Outline/teks ungu |
| `purple-50` | `#F0ECFF` | Tint ungu |
| `warning-700` | `#A86210` | Status menunggu |
| `warning-50` | `#FFF1DD` | Badge menunggu |
| `danger-700` | `#B91C1C` / `#C65353` | Ditolak/error |
| `danger-50` | `#FFF0EF` | Badge/error |
| `info-700` | `#397ABF` | Info |
| `info-50` | `#D7EAFF` | Badge info |
| `cream-300` | `#FEDB89` / `#FFE0B8` | Ilustrasi/aksen |
| `neutral-400` | `#B3B3B3` | Disabled/placeholder |

**Gradient:**

| Penggunaan | Stops |
|---|---|
| Hero Beranda | `#0B8B58` → `#18AA70` |
| Hero Grup | `#8067D9` → `#9C83EF` |
| Header Bagi Rata | `#16A36A` → `#2AB47A` |
| Card Tagihan Saya | `#ECF9F3` → `#F4F0FF` |
| Detail Pengeluaran | `#FFFFFF` → `#F2FBF7` |

### 2.2 Tipografi

**Font asli Figma (tersedia):**

- **Plus Jakarta Sans** — 1.191 text node. Weight: Regular 400, Medium 500, SemiBold 600, Bold 700, ExtraBold 800.
- **Fredoka One** — 5 node, untuk display/logo: headline landing `32/38.4`, "Rp" pada ilustrasi `32`.
- **Lato** — 3 node (stray, bukan bagian sistem; tidak dipakai).

**Skala terukur:**

| Peran | Font | Size / Line-height | Weight |
|---|---|---|---|
| Display landing | Fredoka One | 32 / 38.4 | 400 |
| H1 onboarding | Plus Jakarta Sans | 28 / 42 | 400 |
| Nominal hero | Plus Jakarta Sans | 25 / 37.5 | 700 |
| Total grup | Plus Jakarta Sans | 24 / 30 | 700 |
| Judul grup hero | Plus Jakarta Sans | 19 / 28.5 | 700 |
| Section title | Plus Jakarta Sans | 16 / 24 | 800 |
| Button | Plus Jakarta Sans | 16 / 24 | 700 |
| Page title | Plus Jakarta Sans | 16 / 24 | 800 |
| Card title | Plus Jakarta Sans | 14 / 21 | 700 |
| Body | Plus Jakarta Sans | 14 / 21 | 400 |
| Body small | Plus Jakarta Sans | 12 / 18 | 400 |
| Caption | Plus Jakarta Sans | 11 / 13.5 | 400 |
| Micro | Plus Jakarta Sans | 9 / 13.5 | 400/700 |
| Nav label | Plus Jakarta Sans | 12 | 600/700 |

### 2.3 Spacing, radius, shadow

- Grid dasar: 4px. Umum: 8, 12, 16, 20, 24, 32.
- Page padding: **20px** (beberapa hero 24px).
- Card padding: **15–18px**.
- Section gap: 20–24px.
- Radius dominan: **16px** (165 node), 14px (66), 13px (82), 18px, 20px, 24px, pill.
- Back button: 42×42, radius 13, shadow `0 3 13 #1A412C@8%`.
- Card shadow: `0 5 16 #234B36@5%`.
- Button shadow: `0 8 20 #16A36A@22%`.
- Input border: 1px `#E6EDE9`.
- Topbar: 70–77px, background `#FFFFFF@95%`.
- Bottom nav: 77px, item 65×60, center FAB.

---

## 3. Komponen

Figma memakai **library component instances** (hanya 1 component lokal: `Loading - Start`). Instance yang dipakai:

| Komponen | Jumlah | Spesifikasi terukur |
|---|---:|---|
| `Button/Primary` | 31 | h52, r16, bg `#087C4C`, teks 16 Bold putih, shadow hijau |
| `Button/Secondary` | 5 | h52, r16, bg `#E5F5EC`, teks `#087C4C` |
| `Button/Primary/Trailing icon` | 1 | h52, gap 8 |
| `Button/Primary/Leading icon` | 1 | h52, gap 8 |
| `Input/Value/Placeholder` | 10 | teks 14 Regular `#596D62` |
| `Input/Value/Filled` | 6 | teks 14 Regular `#20352B` |
| `Input/Filled` | 2 | label 14 Bold + nilai |
| `Input/Error` | 1 | pesan error 14 + helper 12 `#B91C1C` |
| `Navigation/Item/*` | 23 | 65×60, ikon + label 12 |
| `Card/Group/Info` | 3 | judul 14 Bold, meta 12 |
| `Card/Group/Amount` | 3 | nominal 12 Bold |
| `Feedback/State/Empty` | 3 | bg `#E5F5EC`, r16, pad 32/24, judul 24 Bold |
| `Feedback/State/Error` | 3 | bg `#FFF0EF`, r16, judul 24 Bold |

Pola yang harus dibuat sebagai komponen HTML/CSS reusable:

1. App shell: topbar (back/title/action), bottom nav 5 item + center FAB.
2. Button primary/secondary/ghost/danger/icon.
3. Input, password, money input, select/dropdown, checkbox, radio.
4. Card (default, group, summary, status).
5. Badge status (belum, menunggu, lunas, ditolak).
6. Avatar + avatar stack.
7. Progress bar.
8. Accordion (split bill member card).
9. Bottom sheet, modal, toast.
10. Empty/error/success state.
11. Skeleton.
12. Tabs/segmented control.
13. Image preview.

---

## 4. Prototype flow (135 reaction)

Alur utama yang terverifikasi:

```text
Loading Start → Loading End → Loading Final → Landing
Landing → SignUp / SignIn
SignIn → Beranda / Forgot Password
SignUp → SignIn
Forgot Password → Cek Email → SignIn

Beranda → Notifikasi
Beranda → Tampilan Grup
Beranda → Create Group
Beranda → Tambah Pengeluaran
Beranda → Riwayat Pembayaran
Beranda → Halaman Profil

Tampilan Grup → Tambah Pengeluaran
Tampilan Grup → Daftar Tagihan / Status Pembayaran
Tampilan Grup → Selesaikan Grup (Belum/Sudah Lunas)
Create Group → Tampilan Grup
Group Invitation → Tampilan Grup

Tambah Pengeluaran → Foto Struk → Hasil Pembacaan
Tambah Pengeluaran → Catat Manual → Pilih Group Tujuan
Pilih Group Tujuan → Atur Pembagian (Bagi Rata)
Atur Pembagian → Nominal Khusus
Atur Pembagian → Pilih Penanggung Dana → Tampilan Grup

Daftar Tagihan → Detail Transfer
Detail Transfer → Kirim Bukti → Konfirmasi Bukti
Konfirmasi → Daftar Tagihan / Status Pembayaran
Status Pembayaran → Verifikasi → Disetujui / Alasan Penolakan
Ditolak → Halaman Ulang Upload Bukti → Kirim Bukti

Halaman Profil → Edit Profil / Notifikasi / Pengaturan Notif /
  Privasi / Kelola Rekening / Bantuan / Keluar
Kelola Rekening → Tambah / Edit Rekening
```

Catatan: prototype memakai beberapa frame duplikat dengan nama sama (mis. dua “Grup Patungan”, dua “Detail Pengeluaran”), jadi mapping final harus memilih frame sesuai konteks.

---

## 5. Assets

| Asset | Status |
|---|---|
| Logo `Icon-PatunganYuk.png` | ✅ sudah ada (1307×945) |
| Ilustrasi hero landing (phone + Rp) | Vektor Figma; perlu diekspor ke `assets/images/landing-hero.svg` |
| Font Plus Jakarta Sans | Google Fonts, tersedia |
| Font Fredoka One | Google Fonts, tersedia |
| Ikon UI | Menggunakan Lucide; bentuk ikon Figma sebagian custom, disesuaikan |
| Image fill | 3 node; tidak krusial untuk layar utama |
| Avatar | Inisial berwarna, bukan foto |
| Struk contoh | Tidak ada aset foto; OCR memakai upload pengguna + dummy |

Tidak ada URL aset Figma yang boleh dipakai langsung di aplikasi. Semua aset harus disimpan lokal.

---

## 6. Gap desain vs master prompt

| Gap | Tindakan |
|---|---|
| Figma hanya 440px (mobile); tidak ada frame tablet/desktop | Implementasi responsive mobile-first, extend ke 768/1024/1440 tanpa mengubah identitas |
| “Nominal Khusus” Figma hanya input nominal manual | Tambahkan mode **Berbasis Item** (accordion, checkbox, qty, shared) sesuai brief; mode manual tetap dipertahankan |
| Beberapa layar belum menampilkan state loading/error lengkap | Tambahkan skeleton, empty, error, offline, disabled |
| Tidak ada dark mode | Tidak diimplementasikan (tidak ada di Figma) |
| Beberapa nama tidak konsisten (`Dito` vs `Bima`, “Anggogta”, “Trasnfer”) | Normalisasi copy di implementasi |
| Prototype belum mencakup seluruh edge case pembayaran | Lengkapi state machine di kode + test |
| Tidak ada frame pengaturan bahasa | Tambahkan toggle ID/EN di Profil → Pengaturan |

---

## 7. Batasan audit

- Audit menggunakan Figma MCP read-only; tidak ada file Figma yang diubah.
- Beberapa komponen adalah instance library, sehingga struktur internal tidak selalu bisa diekspor sebagai komponen lokal. Spesifikasi visual diambil dari instance yang terlihat.
- 55 frame adalah jumlah top-level; beberapa frame adalah varian/duplikat, bukan 55 halaman unik.
- Screenshot referensi disimpan di `docs/figma-export/screens/` **hanya untuk audit**, bukan untuk dipakai sebagai UI.

---

## 8. Kesimpulan

Audit Figma **selesai**. Design system dapat dibangun dengan token nyata: Plus Jakarta Sans + Fredoka One, hijau `#087C4C`/`#16A36A`, ungu `#8B70E8`, radius 16, tombol 52px, kartu putih border `#E6EDE9`, dan bottom nav 77px. Phase 02 dapat dimulai tanpa asumsi visual.
