# LAPORAN PHASE 02 — Design System & UI Foundation

**Tanggal:** 5 Desember 2026
**Status:** ✅ **Selesai**

---

## 1. Deliverable

| Area | File | Status |
|---|---|---|
| Reset & token | `css/reset.css`, `css/variables.css` | ✅ |
| Font lokal | `css/fonts.css`, `assets/fonts/*.woff2` | ✅ Plus Jakarta Sans + Fredoka One |
| Global layout | `css/global.css` | ✅ |
| Komponen | `css/components.css` | ✅ |
| Responsive | `css/responsive.css` | ✅ |
| Landing | `index.html`, `css/pages/landing.css`, `js/pages/landing.js` | ✅ |
| Auth | 5 halaman + `css/pages/auth.css` + `js/pages/auth.js` | ✅ |
| Beranda | `pages/home/index.html`, `css/pages/home.css`, `js/pages/home.js` | ✅ data seed |
| Styleguide | `pages/dev/styleguide.html` + CSS/JS | ✅ |
| Ikon | `assets/icons/*` | ✅ dari logo asli |
| Font/hero | `assets/images/landing-hero.svg` | ✅ ekspor Figma |
| PWA shell | `manifest.webmanifest`, `service-worker.js`, `offline.html` | ✅ |

---

## 2. Token yang diimplementasikan

- **Warna:** `#087C4C` primary, `#16A36A` accent, `#20352B` ink, `#E6EDE9` border, `#8B70E8` purple, `#FFF1DD` warning, `#FFF0EF` danger.
- **Tipografi:** Plus Jakarta Sans (400–800), Fredoka One (display).
- **Radius:** 16px dominan, 13px back button, 24px sheet.
- **Tombol:** 52px, radius 16, shadow hijau.
- **Card:** putih, border 1px, radius 16, shadow tipis.
- **Bottom nav:** 77px, 5 item, FAB tengah.
- **Gradient:** home `#0B8B58 → #18AA70`, group `#8067D9 → #9C83EF`, split `#16A36A → #2AB47A`.

**Penyesuaian aksesibilitas:** teks sekunder digelapkan dari `#718078` ke `#5F7268`; warning dari `#A86210` ke `#8A4F08` agar lolos WCAG AA. Ini deviasi kecil dari Figma yang terdokumentasi.

---

## 3. Halaman yang dapat dicoba

| URL | Fungsi |
|---|---|
| `/index.html` | Landing + splash + language toggle |
| `/pages/auth/sign-in.html` | Sign in + 5 akun demo |
| `/pages/auth/sign-up.html` | Registrasi |
| `/pages/auth/forgot-password.html` | Minta reset |
| `/pages/auth/check-email.html` | Tautan reset simulasi |
| `/pages/auth/reset-password.html` | Reset password |
| `/pages/home/index.html` | Beranda dengan data seed |
| `/pages/dev/styleguide.html` | Design system |

---

## 4. Verifikasi

### Visual
- Screenshot: `docs/qa/landing-390.png`, `landing-1440.png`, `sign-in-390.png`, `home-390.png`.
- Referensi Figma: `docs/figma-export/screens/`.
- Landing mobile/desktop, auth, Beranda, styleguide telah diperiksa.

### Fungsional
- 10 E2E lulus: auth, reset, bahasa, logout, grup, notifikasi, buat grup, reset data demo.
- 65 unit test lulus.
- PWA manifest valid; offline reload Beranda + landing berhasil.
- axe-core 0 serious/critical di 7 halaman.
- Tidak ada horizontal overflow 320–1920 (landing/home) dan 320–1440 (auth/styleguide).

### Keterbatasan
- Halaman grup penuh, expense/OCR, split bill UI, payment verification, profil lengkap belum.
- Tombol “Tambah” menampilkan status Phase 07 secara transparan.
- ID/EN lengkap untuk landing & auth; string Beranda/sheet masih ID (dituntaskan Phase 13).
- Service worker memakai `v0.3.0` (140 aset precache).

---

## 5. Acceptance criteria Phase 02

| Kriteria | Status |
|---|---|
| Styleguide menampilkan token & state | ✅ |
| Token sesuai Figma (dengan penyesuaian kontras) | ✅ |
| Tidak ada overflow 320px | ✅ |
| Komponen keyboard-accessible | ✅ (focus visible, modal trap) |
| Tidak ada console error | ✅ |
| Landing/a11y/responsive | ✅ |
| Arah visual disetujui | ⏳ menunggu review user |

---

## 6. Langkah berikutnya

1. Phase 06: daftar & detail grup penuh.
2. Phase 07: Tambah Pengeluaran, Catatan Manual, OCR.
3. Phase 08: split bill item-based UI.
4. Phase 09–10: pembayaran & verifikasi.
5. Phase 11–12: notifikasi, riwayat, profil, rekening.
6. Phase 13–15: polish, PWA install, E2E regresi.
