# UX ENHANCEMENTS — PatunganYuk

Daftar ini berisi penyempurnaan yang **ditambahkan di atas Figma** untuk kebutuhan fungsional/aksesibilitas. Tidak ada yang mengganti konsep visual. Setiap item wajib dibandingkan dengan Figma setelah audit; jika Figma sudah memiliki solusi, ikuti Figma.

**Legenda prioritas:** P0 = wajib untuk kelayakan, P1 = penting, P2 = nice-to-have.

---

## 1. Sistem umpan balik

| Enhancement | Detail | Alasan | Phase | Prioritas |
|---|---|---|---|---|
| Toast | Sukses/error/info, maks 2 baris, `aria-live`, auto-dismiss 4s, bisa ditutup | Konfirmasi aksi tanpa mengganggu | 02 | P0 |
| Confirmation modal | Untuk hapus, logout, selesai grup, reset | Mencegah aksi destruktif tak sengaja | 02 | P0 |
| Bottom sheet | Aksi cepat mobile, filter, ganti akun | Pola native mobile | 02 | P1 |
| Inline validation | Error di bawah field + ringkasan di atas form | Mempercepat koreksi | 02 | P0 |
| Loading tombol | Spinner + label "Menyimpan…" + disabled | Mencegah double submit | 02 | P0 |
| Skeleton | Untuk dashboard, list, detail | Mengurangi layout shift | 02 | P1 |
| Empty state | Ikon + penjelasan + CTA | Menghindari layar kosong | 13 | P0 |
| Error state | Pesan manusiawi + retry/alternatif | Recovery jelas | 13 | P0 |
| Offline banner | "Mode offline — data hanya di perangkat ini" | Ekspektasi benar | 14 | P1 |

**Contoh copy error:**
- ❌ "QuotaExceededError: DOM Exception 22"
- ✅ "Penyimpanan perangkat penuh. Hapus beberapa foto bukti untuk melanjutkan."

## 2. Split bill — Nominal Khusus (paling kritikal)

| Enhancement | Detail | Alasan | Prioritas |
|---|---|---|---|
| Accordion anggota | Collapsed: avatar, nama, `n item`, total, chevron. Expanded: daftar item. Satu atau banyak boleh terbuka; state dipertahankan. | Layar mobile sempit; fokus per anggota | P0 |
| Sticky summary | Total dialokasikan, total pengeluaran, selisih; selalu terlihat saat scroll | Umpan balik real-time | P0 |
| Progress validasi | Bar/indikator "Cocok" vs "Kurang Rp…" | Mencegah simpan data salah | P0 |
| Checkbox item | Area sentuh 44px, harga satuan & qty terlihat | Input cepat tanpa nominal manual | P0 |
| Qty stepper | − / nilai / +, batas sisa stok, disabled di batas | Mencegah over-alloc | P0 |
| Shared item | Tombol "Bagi bersama" → pilih anggota + bobot; badge "Dibagi 2"; tampilkan porsi | Mencegah double charge | P0 |
| Shared visual | Ikon orang + "Naya & Raka" + "Rp12.500/orang" | Transparansi | P0 |
| Auto-save draft | Debounce 400ms; pulih saat kembali | Kehilangan data saat navigasi | P0 |
| Ringkasan biaya | Subtotal item, pajak, diskon, total per anggota (accordion) | Menjelaskan angka akhir | P0 |
| Peringatan item belum dialokasi | Daftar item + tombol "Alokasikan" | Validasi actionable | P1 |
| Mode switch guard | Pindah Equal ↔ Item ↔ Manual dengan konfirmasi jika sudah ada input | Mencegah perhitungan ganda | P0 |
| Payer indicator | "Ditanggung sendiri" pada baris payer | Menjelaskan payable 0 | P0 |
| Reset alokasi | "Kosongkan pilihan" dengan konfirmasi | Koreksi cepat | P1 |

Detail interaksi accordion:

```text
┌──────────────────────────────────────────┐
│ (A) Naya Putri          3 item   Rp67.500 │  ← collapsed, seluruh header clickable
│                                          │  ▾
├──────────────────────────────────────────┤
│ ☑ Nasi Goreng        1 × Rp35.000  35.000│
│ ☑ Es Teh             2 × Rp10.000  20.000│
│ ☑ Kentang Goreng ½   1 × Rp25.000  12.500│
│   └ Dibagi dengan Raka                   │
│ ☐ Ayam Bakar         1 × Rp45.000         │
└──────────────────────────────────────────┘
```

Ketentuan:
- Header memakai `<button aria-expanded aria-controls>`.
- Checkbox tidak memicu toggle accordion (stopPropagation).
- Perubahan langsung meng-update total tanpa reload.
- Fokus keyboard tetap di kontrol setelah re-render (jangan render ulang seluruh list; update node terkait).

## 3. OCR

| Enhancement | Detail | Prioritas |
|---|---|---|
| Banner simulasi permanen | "Simulasi OCR — hasil dummy, periksa sebelum lanjut" | P0 |
| Preview + ganti foto | Thumbnail besar, tombol ganti/hapus | P0 |
| Loading bertahap | "Mengunggah… → Membaca struk… → Menyusun item…" | P1 |
| Skenario gagal | Tombol "Coba lagi", "Input manual", penjelasan penyebab | P0 |
| Koreksi item | Edit inline, tambah/hapus item, total update | P0 |
| Fallback | Jika kamera ditolak → galeri; jika file invalid → pesan jelas | P0 |

## 4. Pembayaran & verifikasi

| Enhancement | Detail | Prioritas |
|---|---|---|
| Salin rekening/nominal | Tombol copy + toast "Disalin" | P0 |
| Peringatan transfer | "Transfer di luar aplikasi. Jangan transfer ulang jika dana sudah terpotong." | P0 |
| Bukti full-screen | Zoom, pinch, tombol tutup, alt text | P0 |
| Timeline status | 4 langkah dengan waktu | P1 |
| Alasan penolakan | Wajib, counter karakter, contoh alasan | P0 |
| Unggah ulang | Payment baru, riwayat penolakan tetap terlihat | P0 |
| Konfirmasi approve | Ringkasan nominal + pengirim sebelum setujui | P0 |
| Guard role | Tombol verifikasi hanya untuk penerima | P0 |
| Rekening kosong | CTA ke profil penerima / pilih rekening | P1 |

## 5. Grup

| Enhancement | Detail | Prioritas |
|---|---|---|
| Progress ringkas | Persentase + nominal terverifikasi/total | P1 |
| Checklist penyelesaian | Daftar syarat + link ke item bermasalah | P0 |
| Role badge | Owner/Admin/Anda | P1 |
| Undangan | Status pending/kedaluwarsa, cegah duplikat | P1 |
| Search & filter | Debounce 200ms, hasil kosong informatif | P1 |
| Arsip selesai | Read-only banner | P1 |
| Hapus anggota guard | Cegah jika ada tagihan belum lunas | P0 |

## 6. Profil & data

| Enhancement | Detail | Prioritas |
|---|---|---|
| Bahasa | Toggle ID/EN langsung, persist, `lang` attribute | P0 |
| Foto profil | Crop/preview, simpan IndexedDB | P1 |
| Rekening utama | Radio, badge "Utama" | P1 |
| Reset data | Modal ketik `RESET`, jelaskan cakupan | P0 |
| Ekspor data | Unduh JSON (opsional) | P2 |
| FAQ accordion | Pertanyaan umum + kontak fiktif | P1 |

## 7. Aksesibilitas

- Semua ikon tombol punya `aria-label`.
- Modal: focus trap, `aria-modal`, Esc, restore focus.
- Accordion: `aria-expanded`, `aria-controls`, panel `hidden`.
- Checkbox kustom tetap memakai `<input type=checkbox>` (visually hidden) agar keyboard/AT bekerja.
- Error: `aria-invalid`, `aria-describedby`.
- Status tidak hanya warna (ikon + teks).
- Target sentuh 44px.
- `prefers-reduced-motion`.
- Skip link ke konten utama.
- Kontras: lihat `DESIGN_SYSTEM.md`; `#10A068` bukan untuk body text.

## 8. Responsif

| Breakpoint | Enhancement |
|---|---|
| 320–374 | Perkecil padding, nominal 2xl, hindari 3 kolom |
| 375–479 | Standar mobile |
| 480–767 | Card 2 kolom untuk ringkasan |
| 768–1023 | Grid konten + aside, bottom sheet jadi dialog |
| 1024+ | Sidebar, konten maks 1200, tabel pengeluaran |
| 1440+ | Grid 12 kolom, whitespace proporsional |

Larangan:
- Horizontal scroll.
- Bottom nav menutupi konten (padding-bottom shell).
- Input tertutup keyboard (scrollIntoView saat focus).
- Nominal terpotong (gunakan `overflow-wrap`/format singkat di card).

## 9. Microinteraction

- Tombol `:active { transform: scale(.98) }`.
- Checkbox check draw 150ms.
- Accordion height/opacity 180ms.
- Progress width 300ms.
- Sheet slide-up 240ms.
- Toast slide/fade.
- Angka total berubah dengan highlight halus (bukan animasi angka berlebihan).
- Semua dibungkus `prefers-reduced-motion`.

## 10. Copywriting

Prinsip:
- Bahasa sehari-hari, bukan istilah teknis.
- Sebut konsekuensi aksi.
- Hindari menyalahkan pengguna.
- Konsisten: "penanggung dana", "tagihan", "bukti pembayaran", "selesai".

Contoh:
| Konteks | Copy |
|---|---|
| Qty melebihi stok | "Es Teh hanya tersedia 3. Kamu memilih 4." |
| Belum dialokasi | "Masih ada 2 item yang belum dibagi." |
| Total tidak cocok | "Total pembagian kurang Rp12.500 dari total pengeluaran." |
| Tolak bayar | "Alasan penolakan wajib diisi agar pengirim tahu apa yang harus diperbaiki." |
| Transfer ulang | "Kalau dana sudah terpotong, jangan transfer lagi. Unggah bukti yang benar." |
| Grup selesai | "Masih ada 3 tagihan yang belum lunas." |
| OCR | "Ini simulasi. Periksa nama, jumlah, dan harga sebelum melanjutkan." |

## 11. Enhancement yang **tidak** dilakukan

- Dark mode (belum ada bukti di Figma; tambah hanya jika diminta).
- Animasi kompleks/3D.
- Gamifikasi.
- Emoji sebagai pengganti ikon/logo.
- Native `alert/confirm/prompt` sebagai UI utama.
- Perhitungan nominal otomatis yang tidak bisa dikoreksi pengguna.

## 12. Dampak fidelity

Semua enhancement memakai token dan komponen yang sama. Tidak ada perubahan:
- Palet brand.
- Logo.
- Struktur navigasi utama.
- Konsep split bill.
- Alur bisnis inti.

Jika setelah audit Figma ditemukan konflik, **Figma menang** untuk tampilan; enhancement tetap dipertahankan bila tidak mengubah konsep.
