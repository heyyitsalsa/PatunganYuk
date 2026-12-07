# DEPLOYMENT & AKSES — PatunganYuk

**Status:** aplikasi sudah berjalan lokal (landing, auth, Beranda, styleguide). PWA offline sudah diuji di Chrome; deploy Vercel belum dieksekusi pada environment ini.

---

## 1. Prasyarat

- Node.js 20+ (disarankan 22/24) **hanya** untuk server lokal & tooling.
- Browser modern (Chrome/Edge/Safari/Firefox terbaru).
- Untuk PWA penuh: HTTPS atau `localhost`.
- Tidak ada build step. Semua file statis.

> Jangan membuka `index.html` lewat `file://`. ES Modules, `fetch` JSON, dan Service Worker memerlukan HTTP(S).

---

## 2. Menjalankan lokal

### Opsi A — `http-server`

```bash
npx http-server . -p 5173 -a 127.0.0.1 -c-1
```

Buka `http://localhost:5173`.

### Opsi B — Python

```bash
python -m http.server 5173 --bind 127.0.0.1
```

### Opsi C — VS Code Live Server

Klik kanan `index.html` → *Open with Live Server*. Untuk akses HP, set `liveServer.settings.host` ke `0.0.0.0`.

### Opsi D — `serve`

```bash
npx serve . -l 5173
```

Catatan: `serve` dapat melakukan rewrite; untuk MPA ini tidak masalah, tetapi pastikan path `.html` tetap dapat diakses.

---

## 3. Akses dari smartphone (Wi-Fi yang sama)

1. Cari IP laptop:

```powershell
ipconfig
```

Lihat `IPv4 Address` pada adapter Wi-Fi, mis. `192.168.1.10`.

2. Jalankan server yang mendengarkan semua interface:

```bash
npx http-server . -p 5173 -a 0.0.0.0 -c-1
# atau
python -m http.server 5173 --bind 0.0.0.0
```

3. Buka di HP: `http://192.168.1.10:5173`.

4. Jika tidak bisa dibuka:
   - Pastikan HP & laptop di SSID yang sama (bukan guest network).
   - Izinkan firewall (PowerShell **Administrator**):

```powershell
New-NetFirewallRule -DisplayName "PatunganYuk Dev 5173" `
  -Direction Inbound -Protocol TCP -LocalPort 5173 -Action Allow
```

   - Nonaktifkan sementara "AP/client isolation" di router.
   - Coba `ping 192.168.1.10` dari HP (aplikasi ping) atau buka dari browser laptop memakai IP.

5. Batasan: service worker & install PWA **tidak** aktif pada `http://IP` non-localhost. Untuk menguji PWA di HP gunakan HTTPS (bagian 4).

---

## 4. HTTPS untuk pengujian PWA di HP

### Cloudflare Tunnel (tanpa akun untuk quick tunnel)

```bash
# install cloudflared, lalu:
cloudflared tunnel --url http://localhost:5173
```

Gunakan URL `https://xxxx.trycloudflare.com` di HP. Tunnel sementara; cocok untuk demo.

### ngrok

```bash
ngrok http 5173
```

### mkcert (HTTPS lokal dengan sertifikat tepercaya)

```bash
mkcert -install
mkcert 192.168.1.10 localhost
# jalankan server HTTPS dengan sertifikat tersebut
```

Sertifikat harus dipercaya di HP (langkah manual). Untuk kebanyakan kasus, deploy ke hosting HTTPS lebih mudah.

---

## 5. Deploy ke Vercel

### Via dashboard
1. Push project ke GitHub/GitLab.
2. Vercel → *Add New Project* → import repo.
3. Framework Preset: **Other**.
4. Build Command: kosong.
5. Output Directory: `.` (root).
6. Install Command: kosong.
7. Deploy.

### Via CLI
```bash
npx vercel
npx vercel --prod
```

Catatan:
- Karena MPA, tidak perlu rewrite SPA. Deep link `.html` bekerja.
- Jika mengaktifkan `cleanUrls`, pastikan link internal diperbarui; jangan campur.
- SW di root scope; jangan menaruhnya di subfolder.
- Tambahkan header cache untuk `service-worker.js` → `no-cache` (via `vercel.json` pada Phase 14).

---

## 6. Deploy ke Netlify

### Drag & drop
1. Netlify → *Sites* → drag folder project.
2. Publish directory: root.
3. Tidak ada build command.

### CLI
```bash
npx netlify-cli deploy --prod --dir .
```

### `netlify.toml` (rencana Phase 14)
```toml
[build]
  publish = "."

[[headers]]
  for = "/service-worker.js"
  [headers.values]
    Cache-Control = "no-cache"

[[headers]]
  for = "/manifest.webmanifest"
  [headers.values]
    Content-Type = "application/manifest+json"
```

---

## 7. Deploy ke GitHub Pages

1. Push ke repo.
2. Settings → Pages → Source: branch `main`, folder `/ (root)`.
3. Akses `https://<user>.github.io/<repo>/`.
4. **Penting:** jika di subpath, semua path absolut (`/assets/...`) akan rusak. Gunakan path relatif atau `<base href>` yang disesuaikan. Rekomendasi: gunakan custom domain/root, atau Vercel/Netlify.
5. Service worker scope mengikuti subpath; daftarkan dengan path relatif.

---

## 8. Deploy ke Cloudflare Pages

1. Connect repo.
2. Framework preset: None.
3. Build command: kosong.
4. Output directory: `/` (root).
5. Deploy. HTTPS otomatis.

---

## 9. Service Worker & cache

Rencana strategi (detail di `PROJECT_PLAN.md` AD-09):

| Aset | Strategi |
|---|---|
| HTML | Network-first → cache → `offline.html` |
| CSS/JS/ikon/font | Stale-while-revalidate |
| Seed JSON | Network-first; hanya dipakai saat DB kosong |
| Data transaksi | Tidak di-cache; LocalStorage |

Wajib:
- `CACHE_NAME = "pyuk-static-v<BUILD_VERSION>"`.
- `activate`: hapus cache versi lama, `clients.claim()`.
- `message` untuk skip waiting (tombol "Perbarui aplikasi").
- Jangan pernah menghapus LocalStorage dari service worker.
- Naikkan versi setiap deploy yang mengubah aset.

---

## 10. Manifest & ikon

Rencana `manifest.webmanifest`:

```json
{
  "name": "PatunganYuk",
  "short_name": "PatunganYuk",
  "description": "Kelola pengeluaran bersama dan bagi tagihan dengan adil.",
  "start_url": "./index.html",
  "scope": "./",
  "display": "standalone",
  "orientation": "portrait",
  "background_color": "#F7F8FA",
  "theme_color": "#008050",
  "lang": "id",
  "icons": [
    { "src": "assets/icons/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" },
    { "src": "assets/icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" },
    { "src": "assets/icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

Pembuatan ikon dari `Icon-PatunganYuk.png`:
- Kanvas persegi, logo tidak diregangkan (rasio 1.383 dipertahankan).
- Latar brand (hijau/putih) sesuai Figma.
- Maskable: safe zone 80% (logo di dalam lingkaran aman).
- Favicon 32/48 + Apple Touch 180.
- Jangan memotong wordmark secara sembarangan.

---

## 11. Instalasi PWA

**Android Chrome:** buka URL HTTPS → menu ⋮ → *Install app*.
**iOS Safari:** Share → *Add to Home Screen* (tidak ada prompt otomatis).
**Desktop:** ikon install di address bar / menu.

Sertakan panduan di `pages/profile/about.html` dan landing.

---

## 12. Checklist pra-deploy

- [ ] Semua path aset relatif dan case-sensitive benar.
- [ ] Tidak ada referensi ke `file://` atau URL Figma sementara.
- [ ] Seed JSON dapat di-fetch.
- [ ] `manifest.webmanifest` & ikon 192/512 ada.
- [ ] SW terdaftar di root dan versi cache dinaikkan.
- [ ] Deep link & refresh setiap halaman bekerja.
- [ ] Tidak ada console error.
- [ ] Uji 320/390/768/1440.
- [ ] Uji offline setelah load pertama.
- [ ] Data tetap setelah refresh & setelah update SW.
- [ ] Rekening & data pribadi fiktif.

---

## 13. Troubleshooting

| Gejala | Penyebab umum | Solusi |
|---|---|---|
| Halaman putih | ES module dimuat via `file://`, path salah, atau error JS | Jalankan HTTP server; cek DevTools Console/Network |
| `Failed to fetch` JSON | Path salah / server tidak menyajikan JSON | Cek Network; pastikan `data/*.json` ada |
| Aset 404 di GitHub Pages | Path absolut pada subpath | Gunakan path relatif/base |
| Perubahan tidak muncul | SW cache lama | Hard reload; Application → Unregister; naikkan versi cache |
| PWA tidak bisa install | Bukan HTTPS / manifest/ikon invalid | Cek Application → Manifest; gunakan HTTPS |
| HP tidak bisa akses | Firewall / beda jaringan / AP isolation | Ikuti bagian 3 |
| Data hilang setelah deploy | Beda origin (domain/port) | Data lokal per origin; gunakan domain konsisten |
| LocalStorage penuh | Terlalu banyak data | Hapus media, reset data; cek kuota |
| iOS tidak offline | Batasan Safari / cache belum lengkap | Buka semua halaman utama sekali saat online |

---

## 14. Catatan keamanan & privasi

- Aplikasi static; tidak ada server yang menerima data pengguna.
- Password demo disimpan lokal dan **bukan** keamanan produksi.
- Jangan memasukkan data pribadi/rekening nyata.
- Tambahkan CSP pada phase deploy jika memungkinkan:

```text
default-src 'self'; img-src 'self' blob: data:; style-src 'self'; script-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'
```

(Sesuaikan bila ada inline style/script yang diperlukan.)
