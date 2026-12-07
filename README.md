# PatunganYuk

Aplikasi web **mobile-first** untuk mengelola pengeluaran bersama, membagi tagihan (split bill), menagih anggota, dan memverifikasi pembayaran — dengan data dummy yang tersimpan lokal di browser.

> **Status proyek: visual audit Figma selesai; seluruh alur utama sudah diimplementasikan.**
> Figma `PatunganYuk` diaudit: **55 frame, 4.292 node, 135 prototype link**. Token nyata: **Plus Jakarta Sans + Fredoka One**, primary `#087C4C`, radius 16. Lihat [docs/VISUAL_AUDIT.md](docs/VISUAL_AUDIT.md).
> Tersedia **32 route pengguna + 1 utilitas reset pengujian** yang mencakup landing, auth, Beranda, grup, pengeluaran manual/OCR, split bill (rata/manual/item-based/shared), pembayaran/verifikasi, riwayat, notifikasi, profil, rekening, dan pengaturan. **75 unit test**, **10 E2E + 5 flow + prototype + revision test**, sinkronisasi lokal antartab, axe **0 serious/critical**, responsive **320–1920**, dan **offline PWA** lulus.

---

## 1. Deskripsi

PatunganYuk membantu sekelompok orang (teman, keluarga, rekan kerja) mencatat pengeluaran bersama secara adil:

- Pengeluaran dapat diinput manual atau melalui **simulasi OCR** struk.
- Tagihan dapat dibagi **rata** atau **nominal khusus berbasis item** (checkbox per item, kuantitas, dan item bersama).
- Pajak, diskon, ongkir, service fee, dan tip dialokasikan proporsional.
- Setiap anggota melihat tagihannya, mengunggah bukti transfer, dan penanggung dana memverifikasi atau menolak.
- Progress pembayaran, notifikasi, dan riwayat dihitung dari data yang sama — bukan angka hardcoded.
- Aplikasi dapat dipasang sebagai **PWA** dan tetap dapat membuka data lokal saat offline.

PatunganYuk **tidak memproses uang sungguhan**. Transfer dilakukan di aplikasi bank/e-wallet pengguna; PatunganYuk hanya mencatat dan menyimulasikan verifikasi.

---

## 2. Daftar fitur (target)

| Area | Fitur |
|---|---|
| Autentikasi | Splash, landing, sign in, sign up, forgot/reset password (simulasi), logout, show/hide password, guard sesi, akun pengujian |
| Beranda | Sapaan, ringkasan tagihan/piutang, progress, grup aktif, aktivitas, shortcut, notifikasi |
| Grup | CRUD grup, anggota, undangan, terima/tolak, pencarian, filter aktif/selesai, detail, penyelesaian grup |
| Pengeluaran | Input manual, item, pajak/ongkir/diskon/tip, OCR simulation, koreksi, edit/hapus dengan guard |
| Split bill | Bagi rata, nominal khusus, accordion anggota, checklist item, kuantitas, shared item, nominal manual, pembulatan, validasi total |
| Pembayaran | Daftar tagihan, filter, detail transfer, rekening, salin nominal, upload/preview/ganti bukti, riwayat |
| Verifikasi | Belum bayar → menunggu verifikasi → disetujui/ditolak; alasan penolakan; unggah ulang; notifikasi |
| Notifikasi & riwayat | Notifikasi otomatis, badge, tandai dibaca, deep link, activity history |
| Profil | Edit profil, foto, rekening bank, rekening utama, pengaturan, ubah bahasa ID/EN, FAQ, privasi, logout |
| Platform | Responsive 320–1920px, PWA, service worker, offline fallback, aksesibilitas, reduced motion |
| Data pengujian | Seed data realistis, reset data lewat utilitas dev, login akun pengujian lewat form biasa |

---

## 3. Technology stack

- HTML5 semantik, CSS3 (Flexbox, Grid, media queries, custom properties)
- Vanilla JavaScript + ES Modules
- JSON sebagai seed data
- LocalStorage untuk data aplikasi
- IndexedDB untuk gambar struk/bukti/foto profil
- Web App Manifest + Service Worker
- Lucide Icons (inline SVG, tanpa dependency runtime)
- Node.js **hanya untuk tooling dan unit test** (bukan runtime aplikasi)
- Playwright **opsional** untuk E2E (bukan framework UI)

**Tidak digunakan:** React, Vue, Angular, Next.js, Svelte, Tailwind, Bootstrap, backend/server database.

---

## 4. Struktur project (rencana)

Struktur ini akan dibuat pada Phase 02 dan dapat disesuaikan setelah audit Figma.

```text
PatunganYuk/
├── index.html                  # landing + splash gate
├── manifest.webmanifest
├── service-worker.js
├── offline.html
├── README.md
├── package.json                # tooling & unit test saja
├── pages/
│   ├── auth/                   # sign-in, sign-up, forgot-password, reset-password
│   ├── home/                   # dashboard
│   ├── groups/                 # list, detail, create/edit, invitations
│   ├── expenses/               # list, create, detail, OCR review
│   ├── split-bill/             # atur pembagian
│   ├── payments/               # tagihan, detail transfer, verifikasi
│   ├── history/
│   ├── notifications/
│   └── profile/                # profil, rekening, settings, FAQ
├── css/
│   ├── reset.css
│   ├── variables.css
│   ├── global.css
│   ├── components.css
│   ├── responsive.css
│   └── pages/
├── js/
│   ├── core/                   # db, router, guards, session, i18n
│   ├── components/             # shell, modal, sheet, toast, dsb.
│   ├── services/               # group, expense, split, payment, notification
│   ├── utils/                  # money, date, id, validation, dom
│   ├── pages/                  # controller per halaman
│   └── app.js
├── data/                       # seed JSON
├── assets/
│   ├── images/
│   ├── icons/
│   │   └── Icon-PatunganYuk.png
│   └── fonts/
├── tests/                      # unit + e2e
└── docs/
```

---

## 5. Cara menjalankan aplikasi

```bash
# Node.js 20+
npm test          # 75 unit test (money, split, payment, DB, auth, seed, time, fee, reminder)
npm run seed      # regenerasi data/*.json secara konsisten
npm run serve     # http-server di http://localhost:5173
npm run qa:compare  # regenerasi 36 perbandingan Figma vs implementasi (server harus berjalan)
npm run qa:responsive  # audit 10 viewport × 39 route + EN + modal/sheet
npm run qa:prototype   # flow prototype, role owner/admin/member, data persist
npm run qa:revision2   # foto profil, back, item split, reminder, fee, sync, timestamp
npm run qa:group-photo  # foto grup: simpan, tampil, ganti, sinkron, persist, gating
# alternatif: python -m http.server 5173
# alternatif: VS Code Live Server
```

Buka `http://localhost:5173`. Jangan membuka `index.html` lewat `file://` karena ES Modules, `fetch` JSON, dan service worker memerlukan HTTP.

Halaman yang tersedia saat ini:

- `/index.html` — landing + splash
- `/pages/auth/*` — sign in/up, forgot, check email, reset password
- `/pages/home/index.html` — Beranda
- `/pages/groups/*` — daftar, buat, detail, undangan, selesai
- `/pages/expenses/*` — pilih grup, tambah, manual, OCR capture/review, detail
- `/pages/split-bill/setup.html` — bagi rata / manual / item-based / shared
- `/pages/split-bill/payer.html` — pilih penanggung dana
- `/pages/payments/*` — tagihan, transfer, upload, konfirmasi, status, verifikasi, riwayat
- `/pages/notifications/index.html`
- `/pages/profile/*` — profil, edit, rekening, pengaturan, ubah password, FAQ, privasi
- `/pages/dev/styleguide.html` — design system
- `/pages/dev/reset-data.html` — utilitas reset data pengujian (tidak ditautkan dari UI pengguna)

Masuk melalui form Sign In biasa. Daftar akun pengujian ada di [docs/DUMMY_DATA.md](docs/DUMMY_DATA.md) (password `demo123`). Panel akun demo tidak ditampilkan di UI.

---

## 6. Akun pengujian

Data seed berisi 7 akun. Login melalui form Sign In biasa; panel akun demo tidak ditampilkan di UI. Semua memakai password `demo123` (simulasi lokal):

| Email | Nama | Peran utama |
|---|---|---|
| `naya@demo.patunganyuk.id` | Naya Putri | Owner grup, penanggung dana, kreditor |
| `raka@demo.patunganyuk.id` | Raka Pratama | Admin grup, debitur pending/rejected, owner grup selesai |
| `sasa@demo.patunganyuk.id` | Sasa Amelia | Member dengan pembayaran pending |
| `bima@demo.patunganyuk.id` | Bima Saputra | Admin Trip Bandung, penerima pembayaran |
| `dewi@demo.patunganyuk.id` | Dewi Lestari | Member dengan tagihan lunas |
| `pani@demo.patunganyuk.id` | Vani Rahma | Akun tanpa grup, untuk uji empty state |
| `fajarph@demo.patunganyuk.id` | Fajar Putra | Akun tanpa grup, untuk uji empty state |

Detail grup, rekening, status pembayaran, skenario uji, dan reset ada di [docs/DUMMY_DATA.md](docs/DUMMY_DATA.md).

> Password dan seluruh data hanya simulasi lokal. Jangan gunakan data pribadi/rekening nyata.

---

## 7. Cara mengakses dari HP (satu Wi-Fi)

```powershell
# Windows — cari IP lokal
ipconfig

# jalankan server yang listen ke semua interface
npx http-server . -p 5173 -a 0.0.0.0 -c-1
# alternatif: python -m http.server 5173 --bind 0.0.0.0
```

Buka di HP: `http://<IP-LAPTOP>:5173` (contoh `http://192.168.1.10:5173`).
Jika gagal: izinkan port 5173 di Windows Firewall, pastikan HP dan laptop di jaringan yang sama, dan router tidak mengaktifkan AP/client isolation.

Catatan: PWA install dan service worker memerlukan **HTTPS** (atau `localhost`). Untuk uji PWA di HP, gunakan URL deploy HTTPS atau tunnel (mis. Cloudflare Tunnel/ngrok).

---

## 8. Deployment

Ringkasan (detail di [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)):

- **Vercel:** import repo → framework preset *Other* → build command kosong → output directory `.` → deploy.
- **Netlify:** drag-and-drop folder atau hubungkan repo → publish directory `.` → build command kosong.
- **GitHub Pages / Cloudflare Pages:** sama, static, tanpa rewrite khusus karena aplikasi memakai multi-page HTML.
- Seed JSON dan aset harus berada di dalam folder project (tanpa URL sementara Figma).
- Service worker wajib dinaikkan versi cache setiap rilis.

---

## 9. Instalasi PWA

- **Android (Chrome):** buka URL HTTPS → menu ⋮ → *Install app* / *Add to Home screen*.
- **iOS (Safari):** buka URL HTTPS → Share → *Add to Home Screen*.
- **Desktop (Chrome/Edge):** ikon install di address bar.

Panduan lengkap akan disertakan di halaman profil dan `docs/DEPLOYMENT.md` setelah manifest dan ikon 192/512 dibuat pada Phase 14.

---

## 10. Reset data pengujian

Tombol reset tidak ditampilkan pada antarmuka pengguna. Untuk pengujian, buka `/pages/dev/reset-data.html` (tidak ditautkan dari navigasi pengguna), lalu tekan **Reset data sekarang**. Utilitas ini menghapus LocalStorage + IndexedDB milik aplikasi lalu memuat ulang seed JSON, tanpa menyentuh data browser lain.

---

## 11. Batasan

- Autentikasi dan verifikasi pembayaran adalah **simulasi lokal**, bukan keamanan produksi.
- OCR adalah **simulasi**; tidak ada pembacaan gambar/ML sungguhan.
- Data tersimpan per browser/perangkat. Sinkronisasi lokal berjalan antar-tab pada origin yang sama, tetapi **tidak ada sinkronisasi** antar-HP/antar-laptop. Lihat `docs/REALTIME_SYNC.md`.
- Tidak ada transfer uang nyata, email, SMS, atau push notification lintas perangkat.
- Kapasitas LocalStorage terbatas (±5 MB); gambar disimpan di IndexedDB.
- Nama, email, telepon, rekening, dan transaksi seluruhnya fiktif.
- Audit visual Figma **sudah dilakukan** (55 frame, 36 perbandingan side-by-side yang dapat diregenerasi via `npm run qa:compare`). Alur utama sudah diimplementasikan; beberapa varian state digabung ke layar induk.
- ID/EN sudah lengkap untuk landing dan autentikasi; halaman internal baru masih Bahasa Indonesia dan perluasan copy masuk backlog Phase 13.
- Service worker memakai versi `v0.5.1`; versi cache harus dinaikkan setiap deploy aset.
- QR undangan memakai QR statis; tautan teks sudah dinamis.

---

## 12. Dokumentasi

| Dokumen | Isi |
|---|---|
| [docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md) | Scope, keputusan teknis, roadmap 15 phase, risiko, definition of done |
| [docs/FIGMA_AUDIT.md](docs/FIGMA_AUDIT.md) | Inventaris 55 frame, token, komponen, prototype, aset |
| [docs/FIGMA_SCREEN_MAPPING.md](docs/FIGMA_SCREEN_MAPPING.md) | Pemetaan layar → route → komponen → data |
| [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | Design tokens, komponen, aksesibilitas |
| [docs/DATA_SCHEMA.md](docs/DATA_SCHEMA.md) | Entitas, relasi, storage, migrasi, seed |
| [docs/BUSINESS_LOGIC.md](docs/BUSINESS_LOGIC.md) | Aturan uang, split engine, pembulatan, state machine |
| [docs/USER_FLOW.md](docs/USER_FLOW.md) | Alur pengguna utama dan edge case |
| [docs/UX_ENHANCEMENTS.md](docs/UX_ENHANCEMENTS.md) | Penyempurnaan UX yang diusulkan |
| [docs/IMPLEMENTATION_PROGRESS.md](docs/IMPLEMENTATION_PROGRESS.md) | Status per phase |
| [docs/TEST_REPORT.md](docs/TEST_REPORT.md) | Rencana & hasil pengujian (jujur, berbasis eksekusi) |
| [docs/DUMMY_DATA.md](docs/DUMMY_DATA.md) | Akun, grup, pengeluaran, rekening, status pembayaran, skenario uji, reset data |
| [docs/REALTIME_SYNC.md](docs/REALTIME_SYNC.md) | Arsitektur sinkronisasi lokal, batasan lintas perangkat, rekomendasi backend |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Local, LAN, Vercel, Netlify, PWA |
| [docs/PHASE_01_REPORT.md](docs/PHASE_01_REPORT.md) | Laporan audit Figma & perencanaan |
| [docs/PHASE_02_REPORT.md](docs/PHASE_02_REPORT.md) | Laporan design system, landing, auth, Beranda |
| [docs/VISUAL_AUDIT.md](docs/VISUAL_AUDIT.md) | Audit visual seluruh halaman, temuan, perbaikan, status |
| [docs/figma-export/SPECS.md](docs/figma-export/SPECS.md) | Spesifikasi lokal frame & komponen Figma |
| [docs/figma-export/design-tokens.json](docs/figma-export/design-tokens.json) | Token desain terukur |
| [docs/figma-export/frames.json](docs/figma-export/frames.json) | Inventaris 55 frame + gambar referensi |
