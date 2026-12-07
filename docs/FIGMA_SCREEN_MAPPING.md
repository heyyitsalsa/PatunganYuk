# FIGMA SCREEN MAPPING — PatunganYuk

**Status:** ✅ Terverifikasi dari Figma
**File key:** `v8gZd55KqtnuRx5BEoAHzV`
**Sumber:** 55 frame top-level, 4.292 node.
**Catatan:** Beberapa frame adalah varian/duplikat, bukan halaman unik.

---

## 1. Route convention

Static multi-page HTML. Parameter lewat query string agar refresh aman tanpa rewrite.

```text
/index.html
/pages/auth/sign-in.html?returnTo=...
/pages/groups/detail.html?id=grp_001
/pages/expenses/detail.html?id=exp_001
/pages/split-bill/setup.html?expenseId=exp_001&mode=item
```

ID prefix: `usr_`, `grp_`, `mem_`, `inv_`, `exp_`, `itm_`, `alc_`, `bil_`, `pay_`, `bnk_`, `ntf_`, `act_`, `med_`.

---

## 2. Mapping frame → route

### 2.1 Onboarding & auth

| Frame | ID | Route | Implementasi |
|---|---|---|---|
| Loading - Start | `1:1398` | `index.html` (splash state) | Splash overlay, progress |
| Loading - End | `1:1354` | `index.html` (splash state) | Splash selesai |
| Loading - Final | `1:1376` | `index.html` (splash state) | Splash → landing |
| Landing Page | `1:1058` | `index.html` | Hero ilustrasi + CTA (tanpa logo/toggle bahasa) |
| SignUp | `1:932` | `pages/auth/sign-up.html` | Form + validasi |
| SignIn | `1:983` | `pages/auth/sign-in.html` | Form login + Google (tanpa panel akun demo) |
| Forgot Password | `1:1037` | `pages/auth/forgot-password.html` | Email + info simulasi |
| Cek Email | `1:1115` | `pages/auth/check-email.html` | Konfirmasi + tautan demo |
| Reset Password (enhancement) | — | `pages/auth/reset-password.html` | Form password baru dari token simulasi |

### 2.2 Beranda & grup

| Frame | ID | Route | Implementasi |
|---|---|---|---|
| Beranda | `1:1140` | `pages/home/index.html` | Hero gradient, ringkasan, grup, aktivitas |
| Create Group | `1:1291` | `pages/groups/create.html` | Form + pilih anggota |
| Tampilan Grup | `1:1941` | `pages/groups/detail.html?id=` | Hero ungu, anggota, tagihan, pengeluaran |
| Grup Patungan (varian 1) | `1:2624` | `pages/groups/index.html` | Daftar grup, search/filter |
| Grup Patungan (varian 2) | `1:3753` | `pages/groups/index.html` | Empty/search state variant |
| Group Invitation | `1:1420` | `pages/groups/invitations.html` | Terima/tolak |
| Pilih Group Tujuan | `1:2430` | `pages/expenses/select-group.html` | Dipilih setelah input manual/OCR, sebelum split |
| Selesaikan Grup - Belum Lunas | `1:2117` | modal `#complete-group` | Checklist gagal |
| Selesaikan Grup - Sudah Lunas | `1:2213` | modal `#complete-group` | Konfirmasi sukses |

### 2.3 Pengeluaran & split bill

| Frame | ID | Route | Implementasi |
|---|---|---|---|
| Tambah Pengeluaran | `1:1552` | `pages/expenses/add.html` | Manual vs foto struk |
| Foto Struk | `1:1614` | `pages/expenses/ocr-capture.html` | Kamera/galeri + preview |
| Hasil Pembacaan | `1:1648` | `pages/expenses/ocr-review.html` | Koreksi item OCR |
| Catat Manual | `1:1771` | `pages/expenses/manual.html` | Form item & biaya |
| Detail Pengeluaran (lengkap) | `1:398` | `pages/expenses/detail.html?id=` | Rincian + anggota + transfer |
| Detail Pengeluaran (status) | `1:566` | `pages/expenses/detail.html?id=&view=status` | Progress & status |
| Pilih Penanggung Dana | `1:870` | `pages/split-bill/payer.html?expenseId=` | Pilih payer + rekening |
| Atur Pembagian - Bagi Rata | `1:2497` | `pages/split-bill/setup.html?mode=equal` | Checkbox anggota |
| Atur Pembagian - Nominal Khusus (collapsed) | `1:2700` | `pages/split-bill/setup.html?mode=custom` | Manual nominal |
| Atur Pembagian - Nominal Khusus (expanded) | `1:2833` | `pages/split-bill/setup.html?mode=custom` | Input aktif |
| **Enhancement baru** | — | `pages/split-bill/setup.html?mode=item` | Item-based accordion (di luar Figma, sesuai brief) |

### 2.4 Pembayaran & verifikasi

| Frame | ID | Route | Implementasi |
|---|---|---|---|
| Daftar Tagihan | `1:3341` | `pages/payments/index.html` | Filter status + card |
| Detail Transfer | `1:3527` | `pages/payments/transfer.html?id=` | Rekening, salin nominal |
| Kirim Bukti Pembayaran | `1:3604` | `pages/payments/upload.html?id=` | Upload/preview |
| Konfirmasi Bukti Transfer | `1:3664` | `pages/payments/confirm.html?id=` | Konfirmasi kirim |
| Halaman Ulang Upload Bukti | `1:3710` | `pages/payments/upload.html?id=&retry=1` | Alur ditolak |
| Status Pembayaran | `1:3104` | `pages/payments/status.html?id=` | Timeline |
| POV Anggota - Verifikasi | `1:3228` | `pages/payments/verify.html?id=` | Approve/reject |
| POV Anggota - Disetujui | `1:3299` | `pages/payments/status.html?id=&approved=1` | Success |
| Riwayat Pembayaran | `1:270` | `pages/payments/history.html` | Filter + ringkasan |
| Simulasi Lunas | `1:140` | `pages/groups/detail.html?id=&state=paid` | Semua lunas |
| Simulasi Sudah Lunas | `1:2968` | `pages/groups/detail.html?id=&state=paid` | Rekap kontribusi |

### 2.5 Profil & pengaturan

| Frame | ID | Route | Implementasi |
|---|---|---|---|
| Halaman Profil | `1:697` | `pages/profile/index.html` | Statistik + menu |
| Edit Profil | `1:3812` | `pages/profile/edit.html` | Form + foto |
| Kelola Rekening | `1:1864` | `pages/profile/bank-accounts.html` | List + primary |
| Tambah Rekening | `1:2300` | `pages/profile/bank-account-form.html` | Form |
| Edit Rekening | `1:2336` | `pages/profile/bank-account-form.html?id=` | Form edit |
| Pengaturan Notif | `1:3859` | `pages/profile/settings.html` | Toggle + bahasa |
| Ubah Kata Sandi | `1:3939` | `pages/profile/change-password.html` | Form password |
| Bantuan FAQ | `1:3979` | `pages/profile/faq.html` | Accordion |
| Privasi Dan Keamanan | `1:4060` | `pages/profile/privacy.html` | Konten |
| Notifikasi | `1:813` | `pages/notifications/index.html` | Baru/sebelumnya |

### 2.6 State & role view

| Frame | ID | Route/komponen | Implementasi |
|---|---|---|---|
| Empty — Belum Ada Grup | `1:4112` | `components/empty-state` | CTA buat grup |
| Empty — Belum Ada Pengeluaran | `1:4120` | `components/empty-state` | CTA tambah |
| Empty — Pencarian Grup | `1:4127` | `components/empty-state` | Reset pencarian |
| Error — OCR Gagal | `1:4134` | `components/error-state` | Retry/manual |
| Error — Nominal Tidak Sesuai | `1:4141` | `components/error-state` | Selisih + koreksi |
| Error — Alasan Penolakan | `1:4153` | modal | Textarea wajib |
| POV - Anggota | `1:2372` | role view di group detail | Tampilan anggota |

---

## 3. Navigasi aktual (dari prototype)

- Bottom nav: **Beranda, Grup, Tambah (FAB tengah), Riwayat, Profil**.
- Back button pada topbar (42×42, radius 13).
- Notifikasi dari ikon bell di Beranda.
- Group detail → Tambah Pengeluaran (FAB).
- Tambah → Catat Manual/Foto Struk → Pilih Grup Tujuan (jika belum ada konteks) → Atur Pembagian → Pilih Penanggung Dana → Detail Grup.
- Payment → Transfer → Upload → Confirm → Bills/Status.
- Profile → semua pengaturan; bahasa di Pengaturan; change-password kembali ke Privasi.

---

## 4. Peran & visibilitas

| Aksi | Owner | Admin | Anggota | Payer |
|---|---|---|---|---|
| Edit grup | ✅ | ✅ | ❌ | ❌ |
| Undang anggota | ✅ | ✅ | ❌ | ❌ |
| Tambah pengeluaran | ✅ | ✅ | ✅ | ✅ |
| Atur pembagian | ✅ | ✅ | ✅ | ✅ |
| Verifikasi pembayaran | — | — | — | ✅ (tagihannya) |
| Selesaikan grup | ✅ (hanya jika semua tagihan verified) | ❌ | ❌ | ❌ |

Validasi hak akses memakai relasi `members.role`/`groups.ownerId` di data, bukan nama pengguna. Tombol hanya disembunyikan sebagai lapisan UI; halaman `groups/complete.html` memvalidasi ulang role dan checklist di JavaScript.

---

## 5. Perbedaan yang disengaja dari Figma

1. **Item-based split** ditambahkan pada Nominal Khusus (Figma hanya manual). Ini requirement brief §15B–E.
2. **Mode bahasa ID/EN** ditambahkan di Pengaturan (tidak ada frame-nya).
3. **Tablet/desktop** layout ditambahkan (Figma hanya 440px).
4. **Offline/PWA install** state ditambahkan.
5. Copy typo Figma dinormalisasi (`Anggogta` → `Anggota`, `Trasnfer` → `Transfer`).

Semua penambahan memakai token dan pola visual Figma.
