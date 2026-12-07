# Figma specifications — PatunganYuk

**Source:** Figma file `PatunganYuk` (`v8gZd55KqtnuRx5BEoAHzV`)
**Audit:** 5 Desember 2026, read-only via Figma MCP.
**Local references:** this folder contains all exported frame PNGs.

## Machine-readable files

- `frames.json` — 55 top-level frames with node ID, name, dimensions, and exported image filename.
- `design-tokens.json` — colors, gradients, typography, spacing, radii, shadows, component specs.
- `screens/*.png` — additional screenshots captured directly from MCP before the account hit its Starter-plan tool limit.
- `README.md` — usage note: exports are audit references only, never UI backgrounds.

## Why this file exists

Figma MCP is rate-limited on the Starter plan. The token and frame inventory are stored locally so implementation and QA can proceed without repeatedly reading the same frames.

## Frame grouping

| Group | Frames |
|---|---|
| Auth & onboarding | Loading Start/End/Final, Landing, SignUp, SignIn, Forgot Password, Cek Email |
| Home & groups | Beranda, Create Group, Tampilan Grup, Grup Patungan ×2, Group Invitation, Pilih Group Tujuan, Selesaikan Grup ×2 |
| Expenses & split | Tambah Pengeluaran, Foto Struk, Hasil Pembacaan, Catat Manual, Detail Pengeluaran ×2, Pilih penanggung dana, Atur Pembagian Bagi Rata, Nominal Khusus ×2 |
| Payments | Daftar Tagihan, Detail Transfer, Kirim Bukti, Konfirmasi Bukti, Ulang Upload, Status Pembayaran, Verifikasi, Disetujui, Riwayat, Simulasi Lunas ×2 |
| Profile | Halaman Profil, Edit Profil, Kelola/Tambah/Edit Rekening, Pengaturan Notif, Ubah Kata Sandi, FAQ, Privasi, Notifikasi |
| States | 3 empty states, 3 error states, POV Anggota |

## Verified component specs

| Component | Spec |
|---|---|
| Primary button | 52px high, radius 16, `#087C4C`, white 16/24 Bold, shadow `0 8 20 rgba(22,163,106,.22)` |
| Secondary button | 52px, radius 16, `#E5F5EC`, text `#087C4C` |
| Input | 52px, radius 16, border `#E6EDE9`, horizontal padding 15 |
| Bottom nav | 77px, 5 items, 65×60 item, active `#087C4C`, inactive `#596D62` |
| Card | white, border `#E6EDE9`, radius 16, padding 15, shadow `0 5 16 rgba(35,75,54,.05)` |
| Back button | 42×42, radius 13, shadow `0 3 13 rgba(26,65,44,.08)` |
| Status badges | unpaid neutral, pending `#FFF1DD/#8A4F08`, paid `#E7F6EF/#087C4C`, rejected `#FFF0EF/#B91C1C` |
| Page gutters | 20px (some forms 25–30px), section gap 20–24px |

## Implementation mapping

| Figma frame | Implementation |
|---|---|
| Landing Page | `index.html` |
| SignIn / SignUp / Forgot / Cek Email | `pages/auth/*.html` |
| Beranda | `pages/home/index.html` |
| Grup Patungan | `pages/groups/index.html` |
| Create Group | `pages/groups/create.html` |
| Tampilan Grup | `pages/groups/detail.html` |
| Group Invitation | `pages/groups/invitation.html` |
| Pilih Group Tujuan | `pages/expenses/select-group.html` |
| Tambah Pengeluaran | `pages/expenses/add.html` |
| Catat Manual | `pages/expenses/manual.html` |
| Foto Struk | `pages/expenses/ocr-capture.html` |
| Hasil Pembacaan | `pages/expenses/ocr-review.html` |
| Detail Pengeluaran | `pages/expenses/detail.html` |
| Atur Pembagian | `pages/split-bill/setup.html` |
| Pilih penanggung dana | `pages/split-bill/payer.html` |
| Daftar Tagihan | `pages/payments/index.html` |
| Detail Transfer | `pages/payments/transfer.html` |
| Kirim Bukti | `pages/payments/upload.html` |
| Konfirmasi Bukti | `pages/payments/confirm.html` |
| Status / Verifikasi / Disetujui | `pages/payments/status.html`, `verify.html` |
| Riwayat | `pages/payments/history.html` |
| Notifikasi | `pages/notifications/index.html` |
| Halaman Profil | `pages/profile/index.html` |
| Edit Profil | `pages/profile/edit.html` |
| Kelola/Tambah/Edit Rekening | `pages/profile/bank-accounts.html`, `bank-account-form.html` |
| Pengaturan Notif | `pages/profile/settings.html` |
| Ubah Kata Sandi | `pages/profile/change-password.html` |
| FAQ / Privasi | `pages/profile/faq.html`, `privacy.html` |
| Selesaikan Grup | `pages/groups/complete.html` |
| Empty/error states | integrated in list/form/OCR/split/payment screens |

## Notes

- Figma is 440×956 mobile. Implementations extend responsively to 320–1920 without changing the visual identity.
- Figma “Nominal Khusus” only contained manual nominal; item-based accordion/checkbox/shared behavior is an intentional enhancement required by the brief.
- Output-cap and MCP rate limits prevented exporting every text style as a single JSON. The exported images plus `design-tokens.json` are the retained source of truth.
