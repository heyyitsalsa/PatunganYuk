# PROJECT PLAN — PatunganYuk

**Versi:** 1.0 (Phase 01)
**Tanggal:** 5 Desember 2026
**Status:** Planning selesai; implementasi menunggu audit Figma dan persetujuan Phase 02.

---

## 1. Tujuan

Membangun PWA pengelolaan pengeluaran bersama yang:

1. Mempertahankan identitas visual dan alur utama desain Figma `PatunganYuk`.
2. Memiliki logika bisnis split bill yang akurat sampai satuan rupiah.
3. Menyimpan seluruh data dummy secara lokal dan persist setelah refresh.
4. Dapat digunakan nyaman di smartphone 320–440px, serta tablet/desktop 768–1920px.
5. Dapat diuji end-to-end dari login sampai grup selesai tanpa dead end.
6. Dapat dideploy sebagai static site dan dipasang sebagai PWA.

## 2. Non-goals (tidak dikerjakan)

- Backend, API server, database terpusat, autentikasi nyata, enkripsi produksi.
- Transfer uang, integrasi payment gateway, OCR/ML nyata, push notification lintas perangkat.
- Sinkronisasi multi-perangkat / real-time collaboration.
- Framework frontend apa pun.
- Modifikasi file Figma.

## 3. Batasan & asumsi

| Aspek | Keputusan |
|---|---|
| Path project | Workspace aktual: `C:\Users\Salsa\PROJECT-Salsabilla\PatunganYuk`. Path di brief (`C:\PROJECT-Salsabilla\PatunganYuK`) tidak ada; digunakan path workspace yang benar. |
| Bahasa | Indonesia default, Inggris opsional; persist di profil + LocalStorage; seluruh string lewat i18n dictionary. |
| Mata uang | IDR, integer rupiah, format `Rp1.234.567`. |
| Data | Dummy, seed JSON, LocalStorage + IndexedDB. |
| Target | Mobile-first; enhancement tablet/desktop. |
| Figma | MCP remote terkonfigurasi tetapi **belum terautentikasi** (lihat `FIGMA_AUDIT.md`). Detail visual belum terverifikasi. |

## 4. Keputusan arsitektur

### AD-01 — Multi-Page Application (MPA), bukan SPA router

Setiap halaman adalah HTML mandiri di `pages/<area>/<screen>.html` dengan controller module sendiri. Shell (header, bottom nav, modal host, toast host) di-inject oleh `js/components/shell.js`.

**Alasan:**
- Refresh dan deep link langsung bekerja di static hosting tanpa rewrite/fallback rule.
- Service worker dapat meng-cache per halaman; bundle awal lebih kecil.
- Sesuai struktur folder yang diminta.
- Mengurangi risiko layar putih saat JS gagal pada satu halaman.

**Konsekuensi:** shell di-render ulang tiap navigasi (dapat diterima karena data lokal cepat). Transisi halaman memakai View Transition API bila tersedia, dengan fallback fade CSS.

### AD-02 — Satu dokumen database berversi di LocalStorage

Key: `pyuk.db.v1` berisi envelope:

```json
{ "schemaVersion": 1, "seededAt": "...", "updatedAt": "...", "data": { "users": [], "groups": [], "...": [] } }
```

**Alasan:** operasi multi-koleksi (buat pengeluaran + alokasi + tagihan + notifikasi) harus atomik. Satu `JSON.stringify` + satu `setItem` menghindari state setengah jadi.

**Konsekuensi:** ukuran maksimal dijaga; gambar tidak masuk sini. Tulis dibungkus `try/catch` untuk `QuotaExceededError`, dengan toast dan rollback in-memory.

### AD-03 — IndexedDB untuk media

Database `pyuk-media`, object store `files` (`id`, `blob`, `mime`, `size`, `createdAt`, `ownerUserId`, `kind`). LocalStorage hanya menyimpan `mediaId`. Object URL dibuat saat render dan di-`revoke` saat dilepas.

### AD-04 — Uang selalu integer rupiah

Tidak ada float untuk nominal. Persentase pajak/service dihitung dengan `Math.round` pada level total, lalu dialokasikan dengan **largest remainder method**. Semua fungsi split adalah pure function di `js/utils/money.js` dan `js/services/split-engine.js` agar dapat diuji Node.

### AD-05 — Alokasi item eksplisit

Item-based split memakai record `item_allocations` dengan `mode: "quantity" | "shared"`, `units` (integer) atau `weight` (integer), dan `amount` hasil hitung. Tidak ada pembagian tersembunyi di UI. Shared item memakai bobot, bukan mengurangi stok. Lihat `BUSINESS_LOGIC.md`.

### AD-06 — Tagihan = `expense_allocations`, pembayaran terpisah

`expense_allocations` adalah sumber kebenaran tagihan per anggota per pengeluaran. `payments` mereferensikan satu atau beberapa allocation. Verifikasi pembayaran mengubah payment dan allocation secara atomik; progress dihitung dari allocation berstatus `verified`.

### AD-07 — Auth simulasi dengan guard

`js/core/session.js` menyimpan `pyuk.session.v1` (`userId`, `issuedAt`, `expiresAt`). Setiap halaman internal memanggil `requireAuth()` sebelum render; jika gagal → redirect sign-in dengan `returnTo`. Tidak ada klaim keamanan.

### AD-08 — i18n dictionary, bukan string tersebar

`js/core/i18n.js` memuat `id` dan `en`; elemen memakai `data-i18n`, `data-i18n-placeholder`, `data-i18n-aria-label`. Bahasa disimpan di `user.settings.language` dan mirror di LocalStorage untuk splash/landing sebelum login.

### AD-09 — Service worker: data tidak boleh di-rollback

- Precache: shell, CSS, JS, ikon, halaman utama, `offline.html`.
- HTML: network-first, fallback cache, fallback `offline.html`.
- Aset statis: stale-while-revalidate.
- Seed JSON: network-first; **hanya dipakai saat database kosong**.
- Data transaksi tidak pernah lewat cache HTTP; selalu dari LocalStorage.
- Cache name memakai versi build; `activate` menghapus cache lama.

### AD-10 — Komponen reusable tanpa framework

`js/components/` menyediakan: `shell`, `modal`, `bottom-sheet`, `toast`, `dropdown`, `accordion`, `empty-state`, `skeleton`, `avatar`, `money-input`, `confirm-dialog`, `image-viewer`. Semua memakai DOM API dan template literal, dengan event delegation untuk list agar tidak ada listener ganda.

### AD-11 — Alokasi payer diselesaikan otomatis

Alokasi milik penanggung dana dibuat dengan `payableAmount=0`, `status="verified"`, `isPayerAllocation=true`, sehingga tidak muncul sebagai tagihan dan tidak menghalangi penyelesaian grup.

### AD-12 — Locking transaksi

Pengeluaran tidak dapat diedit/dihapus jika sudah memiliki pembayaran `pending` atau `verified`. Perubahan split setelah final hanya diizinkan jika belum ada pembayaran sama sekali, dengan konfirmasi dan pembentukan ulang alokasi.

## 5. Arsitektur lapisan

```text
pages/*.html
   └─ js/pages/<screen>.js        (controller: baca query, render, event)
        ├─ js/components/*        (UI reusable)
        ├─ js/services/*          (business rules, transaksi data)
        │     └─ js/core/db.js    (load/save/migrate LocalStorage)
        │        └─ js/core/media.js (IndexedDB)
        ├─ js/core/session.js, guard.js, i18n.js
        └─ js/utils/*             (money, date, id, validation, dom)
```

Aturan dependensi:
- `utils` tidak mengimpor `services`/`components`.
- `services` tidak mengimpor DOM.
- `components` tidak menyimpan state bisnis.
- `pages` boleh mengimpor semua lapisan.
- Tidak ada business logic di HTML atau CSS.

## 6. Roadmap 15 phase

| Phase | Deliverable | Exit criteria |
|---|---|---|
| 01 | Audit Figma, screen mapping, schema, arsitektur, docs | Dokumen lengkap; blocker tercatat; user menyetujui |
| 02 | Struktur project, design tokens, reset/global CSS, komponen dasar, ikon PWA 192/512 | Styleguide internal tampil; tidak ada console error; token terverifikasi vs Figma |
| 03 | Seed JSON, `db.js`, `media.js`, migrasi, reset, validasi | Seed konsisten; refresh persist; reset berfungsi; unit test storage |
| 04 | Splash, landing, sign in/up, forgot/reset, guard, akun pengujian | Semua alur auth lulus; guard menolak akses langsung; bahasa persist |
| 05 | Beranda + bottom nav + ringkasan terintegrasi | Semua angka berasal dari data; navigasi tidak dead end |
| 06 | Grup: CRUD, anggota, undangan, filter, selesai | Guard penyelesaian grup bekerja; role dihormati |
| 07 | Pengeluaran manual + item + OCR simulation + koreksi | Total otomatis benar; OCR gagal/berhasil tertangani; draft diteruskan |
| 08 | Split engine: rata, item-based, shared, qty, manual, pajak/diskon, validasi | Unit test split lulus; total selalu sama; tombol validasi benar |
| 09 | Tagihan, detail transfer, rekening, upload bukti | Bukti tersimpan di IndexedDB; salin nominal; status awal benar |
| 10 | Verifikasi/tolak, alasan, unggah ulang, progress | Hanya kreditor dapat verifikasi; status & progress konsisten |
| 11 | Notifikasi otomatis, badge, riwayat, filter | Notifikasi muncul dari aksi; deep link benar |
| 12 | Profil, edit, foto, rekening, settings, FAQ, logout | CRUD rekening; bahasa; logout; reset pengujian lewat utilitas dev |
| 13 | UX polish: modal/sheet/toast/empty/error/validasi/animasi/a11y | Audit keyboard & reduced motion; empty state semua list |
| 14 | Responsive audit 320–1920, manifest, SW, offline, install | Tidak ada overflow; offline shell; Lighthouse PWA installable |
| 15 | E2E, regresi, performa, bug fix, docs final | Acceptance criteria terpenuhi; test report nyata |

## 7. Risiko & mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Figma MCP tidak terautentikasi | Fidelity visual tidak dapat diverifikasi; salah warna/font/layout | **Blocker:** minta user autentikasi/ekspor sebelum Phase 02. Jangan klaim audit visual. |
| LocalStorage penuh | Data gagal tersimpan | Deteksi quota, pesan jelas, bersihkan media yatim, rollback, sarankan reset |
| Pembulatan tidak konsisten | Total meleset 1–n rupiah | Integer + largest remainder + invariant test `sum == total` |
| Shared item dihitung ganda | Tagihan terlalu besar | Model bobot eksplisit; test kasus 1 item 2 anggota; validasi total |
| Edit pengeluaran setelah ada pembayaran | Data historis rusak | Lock edit/hapus jika ada allocation verified/pending; tampilkan alasan |
| Multi-tab menimpa data | Lost update | `storage` event → reload state; timestamp `updatedAt`; konfirmasi |
| iOS PWA terbatas | Install/offline tidak penuh | Dokumentasikan batasan; uji Safari; fallback |
| OCR disalahpahami sebagai nyata | Ekspektasi salah | Label "Simulasi OCR" permanen; copy jelas |
| Scope creep | Tidak selesai | Roadmap phase + acceptance criteria; perubahan besar minta approval |

## 8. Quality gates

Setiap phase dianggap selesai hanya jika:

1. Fitur phase berfungsi dengan data nyata dari storage (bukan hardcoded).
2. Tidak ada console error/warning yang tidak ditangani.
3. Tidak ada horizontal overflow pada 320px dan 1440px.
4. Keyboard navigation dan focus visible pada elemen interaktif baru.
5. `prefers-reduced-motion` dihormati.
6. Unit test terkait lulus (setelah Phase 08).
7. Dokumentasi progress diperbarui.
8. Tidak merusak fitur phase sebelumnya (regresi manual).

## 9. Definition of Done (project)

Mengacu pada Acceptance Criteria brief §28. Ringkasnya:

- Semua layar Figma yang terverifikasi terimplementasi; konsep visual dipertahankan.
- Split bill akurat, termasuk item-based, shared, quantity, pajak/diskon, pembulatan.
- Pembayaran & verifikasi konsisten; tidak ada double counting.
- Data persist, reset berfungsi, tidak ada dead end.
- Responsive 320–1920, PWA installable, offline shell berfungsi.
- Tidak ada bug kritis/console error.
- Dokumentasi lengkap dan test report berdasarkan eksekusi nyata.

## 10. Pertanyaan terbuka (perlu keputusan user)

1. **Akses Figma** — OAuth selesai, tetapi file view-only. Perlu duplikasi file ke drafts, seat Editor, PAT read-only, atau ekspor frame.
2. **Font** — gunakan font asli Figma; fallback **Plus Jakarta Sans** jika tidak tersedia/berlisensi.
3. **Jumlah layar** — akan dikunci setelah audit Figma, bukan dari asumsi.
4. **Akun pengujian** — disetujui memakai Naya, Raka, Sasa, Bima, Dewi; login lewat form biasa.
5. **Target deploy** — **Vercel** (disetujui).

## 11. Estimasi urutan kerja

Phase 02–04 adalah fondasi; jangan melompat ke split bill sebelum storage dan auth stabil. Phase 07–08 adalah inti risiko teknis; sisihkan waktu paling besar untuk unit test. Phase 13–15 bersifat audit menyeluruh, bukan sekadar kosmetik.
