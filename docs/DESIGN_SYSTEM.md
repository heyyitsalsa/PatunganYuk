# DESIGN SYSTEM — PatunganYuk

> **Typography scale (7 Desember 2026):** hierarchy is standardized through
> semantic tokens in `css/variables.css` (`--type-page-title`, `--type-section`,
> `--type-card-title`, `--type-body`, `--type-label`, `--type-meta`,
> `--type-badge`, `--type-amount`) and normalized selectors in `css/components.css`.
> Rules: page title 16/800, section 16/800, card title 14/700, body/input 14/400,
> label 12/700, meta/caption 11/400, badge 10/700, amount 14/700. Home group amount
> stays 16/700 because it is the primary nominal in that card.

**Sumber:** Figma `PatunganYuk` (`v8gZd55KqtnuRx5BEoAHzV`), diverifikasi 5 Desember 2026.
**Status:** ✅ Token nyata, bukan asumsi.

---

## 1. Prinsip

1. **Mobile-first 440px** — semua layar Figma berukuran 440×956. Implementasi diskalakan ke 320–430px dan diperluas ke tablet/desktop.
2. **Hijau untuk uang & aksi**, ungu untuk identitas grup, krem untuk aksen.
3. **Satu CTA utama per layar**; tombol 52px agar mudah disentuh.
4. **Kartu putih di atas surface lembut**, border halus, shadow sangat tipis.
5. **Angka besar dan tegas** — nominal selalu menonjol.

---

## 2. Warna

```css
:root {
  /* Brand */
  --color-primary-700: #087C4C;  /* tombol, link, nav aktif */
  --color-primary-600: #0B8151;
  --color-primary-500: #16A36A;  /* aksen, ikon, progress */
  --color-primary-50:  #E5F5EC;  /* secondary button, tint */
  --color-primary-25:  #F0FAF5;

  /* Ink */
  --color-ink-900: #20352B;      /* teks utama */
  --color-ink-700: #596D62;      /* teks muted */
  --color-ink-600: #5F7268;      /* teks sekunder — digelapkan dari #718078 untuk AA */
  --color-ink-500: #75877D;      /* ikon/meta non-kritis */

  /* Surface */
  --color-surface: #FFFFFF;
  --color-surface-muted: #F7FAF8;
  --color-surface-soft: #F8FDFA;
  --color-border: #E6EDE9;
  --color-border-strong: #95A099;

  /* Secondary / purple */
  --color-purple-500: #8B70E8;
  --color-purple-700: #6850C5;
  --color-purple-900: #46296F;
  --color-purple-50:  #F0ECFF;

  /* Semantic */
  --color-success-700: #087C4C;
  --color-success-50:  #E7F6EF;
  --color-warning-700: #8A4F08;  /* digelapkan dari #A86210 untuk AA */
  --color-warning-50:  #FFF1DD;
  --color-danger-700:  #B91C1C;
  --color-danger-600:  #C65353;
  --color-danger-50:   #FFF0EF;
  --color-info-700:    #397ABF;
  --color-info-50:     #D7EAFF;

  /* Accent */
  --color-cream-300: #FEDB89;
  --color-cream-200: #FFE0B8;
  --color-neutral-400: #B3B3B3;

  /* Gradients */
  --gradient-home: linear-gradient(135deg, #0B8B58 0%, #18AA70 100%);
  --gradient-group: linear-gradient(135deg, #8067D9 0%, #9C83EF 100%);
  --gradient-split: linear-gradient(135deg, #16A36A 0%, #2AB47A 100%);
  --gradient-bill: linear-gradient(135deg, #ECF9F3 0%, #F4F0FF 100%);
  --gradient-expense: linear-gradient(135deg, #FFFFFF 0%, #F2FBF7 100%);
}
```

**Aturan kontras:**
- `#087C4C` di atas putih: aman untuk teks normal (≈5.5:1).
- `#16A36A` di atas putih: **hanya** ikon/teks besar/UI, bukan body text.
- `#5F7268` untuk teks sekunder (versi AA dari `#718078`); `#596D62` untuk teks kecil penting.
- Status tidak boleh hanya warna; selalu sertakan label/ikon.

---

## 3. Tipografi

**Font asli Figma:**
- **Plus Jakarta Sans** (1.191 node) — UI & body.
- **Fredoka One** (5 node) — display/hero dan logo.
- **Lato** (3 node) — stray, tidak dipakai.

```css
--font-sans: "Plus Jakarta Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
--font-display: "Fredoka One", "Plus Jakarta Sans", cursive;
```

| Token | Size / LH | Weight | Pemakaian |
|---|---|---|---|
| `--text-display` | 32 / 38.4 | 400 Fredoka | Hero landing |
| `--text-h1` | 28 / 42 | 400 | “Selamat datang!” |
| `--text-money-hero` | 25 / 37.5 | 700 | Nominal hero |
| `--text-h2` | 24 / 30 | 700 | Total grup |
| `--text-h3` | 19 / 28.5 | 700 | Judul grup |
| `--text-title` | 16 / 24 | 800 | Judul halaman/section |
| `--text-card-title` | 14 / 21 | 700 | Judul card |
| `--text-body` | 14 / 21 | 400 | Body |
| `--text-body-sm` | 12 / 18 | 400 | Meta |
| `--text-caption` | 11 / 13.5 | 400 | Caption |
| `--text-micro` | 9 / 13.5 | 400/700 | Label kecil |
| `--text-button` | 16 / 24 | 700 | Tombol |
| `--text-nav` | 12 | 600/700 | Bottom nav |

Aturan:
- `font-variant-numeric: tabular-nums` untuk nominal.
- Input minimal 16px pada mobile agar iOS tidak zoom (Figma 14px; naikkan di form mobile).
- Letter-spacing nominal hero `-0.7px`; display Fredoka `-1.5px`.

---

## 4. Spacing, radius, shadow

```css
--space-1: 4px;  --space-2: 8px;  --space-3: 12px;
--space-4: 16px; --space-5: 20px; --space-6: 24px;
--space-8: 32px; --space-10: 40px; --space-12: 48px;

--radius-sm: 8px;
--radius-md: 13px;   /* back button, chip */
--radius-lg: 16px;   /* kartu, input, tombol */
--radius-xl: 18px;   /* hero card */
--radius-2xl: 24px;  /* sheet */
--radius-full: 999px;

--shadow-card: 0 5px 16px rgba(35,75,54,.05);
--shadow-button: 0 8px 20px rgba(22,163,106,.22);
--shadow-back: 0 3px 13px rgba(26,65,44,.08);
--shadow-sheet: 0 -8px 32px rgba(32,53,43,.14);
```

Layout:
- Desain 440px; content margin 20px; beberapa hero 24px.
- Topbar 70–77px; bottom nav 77px.
- Section gap 20–24px.
- Card padding 15–18px.
- Touch target minimum 44px.

---

## 5. Komponen

### 5.1 Button

| Variant | Spesifikasi |
|---|---|
| Primary | h52, r16, bg `#087C4C`, teks putih 16/700, padding 16, shadow button |
| Secondary | h52, r16, bg `#E5F5EC`, teks `#087C4C` 16/700 |
| Ghost | teks `#087C4C` 16/700, tanpa bg |
| Danger | bg `#FFF0EF`, teks `#B91C1C` (untuk destructive) |
| Icon | 42×42, r13, bg putih, shadow back, ikon 22 |
| Disabled | opacity .5, tanpa shadow, `cursor:not-allowed` |
| Press | `transform: scale(.98)` 120ms |

### 5.2 Input

- Container h52, r16, bg putih, border 1px `#E6EDE9`, padding 0 15px.
- Label 12/700 `#20352B`, jarak 8px.
- Placeholder 14/400 `#596D62`.
- Fokus: border `#16A36A` + ring 3px `rgba(22,163,106,.15)`.
- Error: border `#B91C1C`, helper 12 `#B91C1C`.
- Password: ikon mata 22 di kanan.
- Money: prefix `Rp`, inputmode numeric, format ribuan.

### 5.3 Navigation

- Bottom nav: 77px, bg putih, border-top 1px `#E6EDE9`, 5 item.
- Item 65×60, ikon 22, label 12, active `#087C4C` 700, inactive `#596D62` 400.
- FAB tengah: 52×52, r16, bg `#087C4C`, ikon plus putih.
- Topbar: 70–77px, bg `#FFFFFF@95%`, back 42×42 r13, judul 16/800.

### 5.4 Card

- bg putih, border 1px `#E6EDE9`, r16, padding 15, shadow card.
- Card grup: judul 14/700, meta 12, nominal 16/700.
- Card ringkasan: bg tint (`#E5F5EC`/gradient), r16–18.
- Card status: border kiri/aksen sesuai status.

### 5.5 Status

| Status | Teks | Background | Ikon |
|---|---|---|---|
| Belum Bayar | `#596D62` | `#EEF1EF` | clock |
| Menunggu Verifikasi | `#8A4F08` | `#FFF1DD` | hourglass |
| Sudah Bayar | `#087C4C` | `#E7F6EF` | check |
| Ditolak | `#B91C1C` | `#FFF0EF` | alert |

### 5.6 Split bill — Nominal Khusus

Figma asli: input nominal manual per anggota (accordion). Enhancement brief:

- Segmented: **Bagi Rata / Nominal Khusus**.
- Di dalam Nominal Khusus: tab **Berdasarkan Item / Nominal Manual**.
- Accordion anggota:
  - collapsed: checkbox, avatar, nama, `n item`, total, chevron.
  - expanded: daftar item dengan checkbox, qty stepper, harga, subtotal, badge shared.
- Shared item: `Bagi bersama` → pilih anggota + bobot.
- Sticky ringkasan: total dialokasikan, pajak/biaya, diskon, selisih.
- Tombol lanjut disabled jika total ≠ total pengeluaran.
- Draft tersimpan per `(expenseId, userId)`.

### 5.7 State

- Empty: bg `#E5F5EC`, r16, padding 32/24, ikon besar, judul 24/700, body 14, CTA.
- Error: bg `#FFF0EF`, judul 24/700, body 14, aksi retry/alternatif.
- Success: bg `#E7F6EF`, ikon check, CTA.
- Skeleton: `#EFF3F1` dengan shimmer; hormati reduced motion.
- Toast: bottom/top, r12, shadow, `aria-live`.
- Modal: max-width 400, r20, scrim `rgba(32,53,43,.48)`.
- Bottom sheet: mobile dari bawah, r24 atas, handle.

### 5.8 Avatar & progress

- Avatar inisial, 32/34/40/46/64, lingkaran penuh, warna deterministik dari palet:
  `#16A36A`, `#8B70E8`, `#8A4F08`, `#397ABF`, `#B24F70`, `#6850C5`.
- Avatar stack overlap -8px, maks 4 + `+n`.
- Progress: track 8px `#E6EDE9`, fill `#16A36A`, r-full, animasi 300ms.

---

## 6. Responsive extension

| Breakpoint | Layout |
|---|---|
| 320–374 | padding 16, font hero turun 1 langkah, card full width |
| 375–479 | padding 20, sesuai Figma |
| 480–767 | konten max 520, card grid 2 kolom untuk ringkasan |
| 768–1023 | sidebar 220 + konten, bottom nav → rail |
| 1024–1279 | sidebar 240, konten max 960 |
| 1280+ | konten max 1200, grid 12 kolom |

Aturan mobile yang wajib:
- Bottom nav fixed + safe-area; konten `padding-bottom`.
- FAB di atas nav.
- Sheet full-width, max-height 90dvh.
- Input `scrollIntoView` saat fokus (keyboard virtual).
- Tidak ada horizontal overflow.

Desktop:
- Bottom nav disembunyikan; sidebar menampilkan Beranda, Grup, Tagihan, Riwayat, Profil.
- Detail grup: main 2fr + aside 1fr.
- Modal tetap dialog; sheet untuk aksi cepat.

---

## 7. Motion

```css
--duration-fast: 120ms;
--duration-base: 180ms;
--duration-slow: 280ms;
--ease-standard: cubic-bezier(.2,.8,.2,1);
--ease-emphasized: cubic-bezier(.2,1.2,.3,1);
```

- Button press 120ms.
- Accordion 180ms.
- Sheet 240ms.
- Toast 180ms masuk / 120ms keluar.
- Progress 300ms.
- `prefers-reduced-motion: reduce` → 0.01ms, tanpa transform.

---

## 8. Aksesibilitas

- Target sentuh ≥44px; nav item 65×60.
- Fokus: `outline: 2px solid #8B70E8; offset: 2px`.
- Label eksplisit; placeholder bukan label.
- Modal/sheet focus trap, Esc, restore focus.
- Accordion `aria-expanded`/`aria-controls`.
- Status dengan teks + ikon.
- Kontras AA; jangan pakai `#16A36A` untuk body text.
- `prefers-reduced-motion`.
- Bahasa halaman `lang="id" | "en"`.

---

## 9. Do / Don't

| ✅ Do | ❌ Don't |
|---|---|
| Pakai token dari Figma | Hardcode hex acak |
| Button 52px | Button kecil <44px |
| Card putih border `#E6EDE9` | Bayangan tebal |
| Nominal tabular | Nominal terpotong |
| Satu CTA utama | Banyak CTA bersaing |
| Empty state dengan CTA | Layar kosong |
| Konfirmasi aksi destruktif | Hapus tanpa dialog |

---

## 10. Aset

- Logo: `Icon-PatunganYuk.png` (jangan ganti).
- Hero landing: ekspor vektor Figma → `assets/images/landing-hero.svg`.
- Font: Plus Jakarta Sans + Fredoka One (Google Fonts; self-host untuk offline).
- Ikon: Lucide inline SVG.
- Avatar: inisial, bukan foto.
