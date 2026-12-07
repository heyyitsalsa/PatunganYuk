# USER FLOW — PatunganYuk

Alur di bawah adalah **target perilaku**. Nama tombol dapat disesuaikan dengan copy Figma setelah audit.

---

## 1. First open & splash

```text
Buka index.html
  ├─ Tampilkan splash (logo + progress) maks 900ms
  ├─ Baca sesi
  │   ├─ Sesi valid ──────────────► Home
  │   ├─ Sesi kedaluwarsa ───────► Sign In (+ toast "Sesi berakhir")
  │   └─ Tidak ada sesi ─────────► Landing
  └─ Jika offline & belum pernah load ─► offline.html
```

Landing → "Masuk" / "Daftar". Landing tidak menampilkan logo, toggle bahasa, atau catatan teknis. Bahasa (ID/EN) diubah dari **Profil → Pengaturan** dan disimpan lokal.

## 2. Autentikasi

### Sign in
1. Isi email + password (show/hide).
2. Validasi inline: email format, password ≥6.
3. Submit → loading tombol.
4. Cocok → buat sesi, arahkan ke `returnTo` atau Home.
5. Gagal → error "Email atau kata sandi salah", fokus ke field pertama.
6. Tidak ada panel akun demo di UI. Akun pengujian hanya didokumentasikan di `docs/DUMMY_DATA.md` dan dimasukkan lewat form.
7. Guard: membuka `/pages/**` tanpa sesi → Sign In dengan `returnTo`.

### Sign up
1. Nama, email, telepon (opsional), password, konfirmasi.
2. Cek email unik → error bila dipakai.
3. Sukses → user dibuat, sesi dibuat, notifikasi selamat datang, redirect Home.
4. Password hanya simulasi; tampilkan catatan.

### Forgot/reset
1. Masukkan email → selalu tampilkan "Jika email terdaftar, tautan reset dikirim" (mencegah enumerasi).
2. Demo: tampilkan tautan reset langsung di UI dengan banner "Simulasi".
3. Reset: token valid → password baru + konfirmasi → sukses → Sign In.
4. Token kedaluwarsa/dipakai → error + minta ulang.

### Ganti akun
1. Profil → Keluar → konfirmasi.
2. Login kembali melalui form Sign In dengan akun lain.
3. Tidak ada panel pemilihan akun demo di UI; daftar akun pengujian ada di `docs/DUMMY_DATA.md`.
4. Draft split tetap tersimpan per pengguna.

### Logout
1. Profil → Keluar → confirmation modal.
2. Hapus sesi, redirect Landing, toast.

---

## 3. Membuat grup & mengundang

1. Home → FAB "+" atau Groups → "Buat grup".
2. Isi nama, deskripsi, warna/ikon.
3. Pilih anggota awal dari user demo (multi-select).
4. Simpan → group + members + activity + notifikasi.
5. Masuk ke Detail Grup; empty state pengeluaran dengan CTA.
6. Undang: Detail → Anggota → "Undang".
7. Pilih user demo → kirim → invitation `pending` + notifikasi ke invitee.
8. Undangan ganda dicegah; tampilkan status "Sudah diundang".

**Penerima:**
1. Notifikasi / Groups → "Undangan saya".
2. Terima → member aktif + activity + notifikasi ke inviter.
3. Tolak → status declined; hilang dari daftar setelah toast.
4. Undangan kedaluwarsa → badge "Kedaluwarsa", tidak bisa diterima.

---

## 4. Menambah pengeluaran (manual)

1. Detail Grup → "Tambah pengeluaran".
2. Pilih metode: Manual atau Foto Struk.
3. Manual:
   - Judul, tanggal, kategori.
   - Pilih penanggung dana (default: saya).
   - Tambah item: nama, qty, harga satuan → subtotal otomatis.
   - Tambah biaya: pajak (rate/nominal), service, ongkir, tip, diskon, lainnya.
   - Total sticky di bawah, update real-time.
4. "Pilih Grup Tujuan" (jika belum ada konteks grup) → validasi judul/item/total, lalu pilih grup.
5. Draft disimpan otomatis (debounce) agar tidak hilang; saat grup dipilih, draft + item dipindahkan ke grup tersebut.
6. Masuk Atur Pembagian → Pilih Penanggung Dana → Detail Grup.

**Edit/hapus:**
- Jika belum ada pembayaran: boleh edit/hapus dengan confirmation.
- Jika ada pembayaran pending/verified: tombol nonaktif + tooltip alasan.
- Hapus = soft delete; konfirmasi menyebut dampak.

---

## 5. OCR simulation

```text
Tambah → Foto Struk
  ├─ Pilih sumber: Kamera / Galeri (jika didukung)
  ├─ Preview gambar
  ├─ "Baca Struk" → loading 1.5–2.5s (skeleton + progress)
  ├─ Hasil:
  │   ├─ Sukses → Review (item terisi)
  │   ├─ Gagal baca → error state + "Coba lagi" / "Input manual"
  │   └─ File invalid → pesan format/ukuran + pilih ulang
  └─ Review:
      ├─ Banner "Simulasi OCR — periksa dan koreksi"
      ├─ Edit nama/qty/harga, hapus/tambah item
      ├─ Pajak/diskon/biaya
      ├─ Total dihitung ulang
      └─ Lanjut → Atur Pembagian
```

Aturan:
- File maks 5 MB, JPEG/PNG/WebP.
- Kamera memakai `capture="environment"` bila tersedia; jika tidak, fallback galeri.
- Skenario gagal dipilih deterministik untuk demo (mis. file > 4 MB atau tombol "Simulasi gagal" di dev/demo) agar QA dapat menguji.
- Hasil OCR **dummy** tetapi itemnya nyata tersimpan dan menjadi sumber split, bukan daftar hardcoded.
- Pengguna dapat memotret ulang; gambar lama diganti, item di-reset setelah konfirmasi.

---

## 6. Atur pembagian

### 6.1 Bagi rata
1. Pilih metode "Bagi Rata".
2. Checkbox anggota aktif; default semua.
3. Preview nominal per anggota + total.
4. "Pilih semua" / "Kosongkan".
5. Lanjut aktif jika ≥1 anggota dan total valid.
6. Ringkasan → Simpan.

### 6.2 Nominal khusus — berbasis item
1. Pilih metode "Nominal Khusus" → tab "Berdasarkan Item".
2. Daftar anggota dalam accordion (tertutup default):
   - collapsed: avatar, nama, "3 item", total bagian, chevron.
   - expanded: checkbox semua item, qty stepper, harga, subtotal, indikator shared.
3. Centang item:
   - item unik → units 1.
   - item qty > 1 → stepper 0..sisa.
   - tombol "Bagi bersama" → pilih anggota lain + bobot.
4. Setiap perubahan → total anggota & total keseluruhan update langsung.
5. Banner selisih:
   - `Sisa belum dialokasikan: Rp…` (merah) → lanjut nonaktif.
   - `Cocok` (hijau) → lanjut aktif.
6. Bukaan/tutupan accordion tidak menghilangkan draft.
7. Pindah halaman lalu kembali → draft dipulihkan.
8. Ringkasan menampilkan breakdown item + pajak/diskon per anggota.
9. Simpan → buat `expense_allocations`, tagihan, notifikasi, activity.

**Guard:**
- Item belum teralokasi semua → daftar item bermasalah.
- Qty melebihi stok → tidak bisa (stepper dibatasi).
- Tidak ada anggota dipilih → error.
- Total tidak sama → tombol nonaktif + selisih.

### 6.3 Nominal khusus — manual
1. Tab "Nominal Manual".
2. Input per anggota; angka diformat ribuan.
3. Selisih real-time.
4. "Isi otomatis sisa" opsional ke anggota terakhir.
5. Simpan hanya jika selisih 0.

### 6.4 Penanggung dana
1. Pilih payer di bagian atas (default pembuat/saya).
2. Payer harus anggota aktif.
3. Ringkasan menandai bagian payer: "Ditanggung sendiri — tidak menjadi tagihan".
4. Total piutang = total − konsumsi payer.

---

## 7. Melihat & membayar tagihan

1. Bottom nav "Tagihan" / Home summary.
2. Filter: Semua, Belum Bayar, Menunggu, Ditolak, Lunas.
3. Pilih tagihan → Detail:
   - Nominal, pengeluaran, grup, penerima.
   - Timeline status.
   - CTA "Bayar" (unpaid/rejected) atau "Lihat bukti" (pending) atau "Lunas" (verified).
4. "Bayar" → Detail Transfer:
   - Rekening penerima + tombol salin nomor.
   - Nominal + tombol salin nominal.
   - Peringatan: transfer dilakukan di luar aplikasi.
   - "Saya sudah transfer" → Upload Bukti.
5. Upload:
   - Pilih gambar, preview, ganti.
   - Konfirmasi → simpan IndexedDB + payment pending.
   - Status berubah; CTA menjadi "Menunggu verifikasi".
6. Jika ditolak:
   - Banner alasan + peringatan jangan transfer ulang jika dana sudah terdebet.
   - "Unggah ulang bukti" → payment baru → pending.

---

## 8. Verifikasi pembayaran (penerima)

1. Notifikasi "Bukti pembayaran dikirim" → Detail Verifikasi.
2. Lihat bukti (tap → full screen zoom).
3. Informasi: pengirim, nominal, tagihan, waktu, rekening tujuan.
4. **Setujui** → confirmation modal → status verified → progress update → notifikasi pengirim.
5. **Tolak** → modal alasan (wajib ≥5 karakter) → status rejected → notifikasi berisi alasan.
6. Jika bukan penerima: tombol tidak tampil; akses langsung → halaman forbidden.
7. Setelah verified: tombol hilang, badge "Lunas", tidak bisa diubah.

---

## 9. Penyelesaian grup

1. Hanya **pemilik grup** yang melihat dan dapat membuka "Selesaikan grup". Admin/member tidak melihat tombol dan diarahkan kembali bila membuka halaman langsung.
2. Modal checklist:
   - Semua pengeluaran final.
   - Semua tagihan lunas.
   - Tidak ada verifikasi tertunda.
3. Jika gagal → item bermasalah + link ke tagihan terkait.
4. Jika lolos → konfirmasi → status completed.
5. Grup pindah ke filter Selesai; read-only; notifikasi semua anggota.
6. Dari daftar selesai → detail tetap bisa dibuka untuk histori.

---

## 10. Notifikasi & riwayat

1. Bell di header / bottom nav → daftar notifikasi.
2. Belum dibaca: dot + latar berbeda.
3. Tap → tandai dibaca + deep link ke entity.
4. "Tandai semua dibaca".
5. Filter: semua / belum dibaca.
6. Riwayat: tab Pembayaran & Aktivitas; filter grup; pencarian.
7. Relative time memakai detik (<60s), menit, jam, lalu hari; diperbarui otomatis tanpa refresh.
8. Empty state dengan card proporsional dan CTA.

---

## 11. Profil, bahasa, rekening

1. Profil → tampilan data + menu.
2. Edit profil → nama, telepon, foto (IndexedDB).
3. Rekening → tambah/edit/hapus; pilih utama; validasi nomor.
4. Pengaturan → bahasa ID/EN (langsung berubah + persist), toggle notifikasi.
5. Ubah password simulasi → validasi lama/baru.
6. FAQ accordion; Privasi; Tentang + install PWA.
7. Reset data → modal ketik `RESET` → hapus DB + media → seed ulang → Landing/Sign In.

---

## 12. Offline

1. Aset sudah pernah dimuat → SW menyajikan shell.
2. Data dibaca dari LocalStorage.
3. Aksi tulis tetap bekerja (lokal); toast "Tersimpan di perangkat".
4. Halaman yang belum pernah di-cache → `offline.html` dengan tombol "Coba lagi".
5. Tidak ada klaim sinkronisasi; banner "Mode offline — data hanya di perangkat ini".

---

## 13. Navigasi & back behavior

- Bottom nav: Beranda, Grup, Tambah, Riwayat, Profil.
- Back memakai route stack per tab (`js/core/navigation.js`): kembali ke halaman logis sebelumnya, mendukung browser Back/Forward, dan memakai fallback parent bila halaman dibuka langsung.
- Contoh: Beranda → Tambah → Manual → Back → Tambah → Back → Beranda.
- `pages/expenses/add.html` yang dibuka langsung memakai fallback Beranda.
- Parameter `groupId`, `expenseId`, dan `bill` dipertahankan di setiap entri stack.
- Modal/sheet tetap dapat ditutup dengan Esc/tombol; Back halaman tidak membuat loop.
- Deep link ke entity yang tidak ada → not-found dengan CTA ke daftar.
- Setelah aksi sukses → kembali ke parent dengan toast, bukan halaman kosong.

---

## 14. Dead-end prevention checklist

- [ ] Setiap empty state punya CTA.
- [ ] Setiap error punya cara keluar (retry/back/manual).
- [ ] Setiap modal bisa ditutup (tombol/Esc/scrim) kecuali proses wajib.
- [ ] Setiap halaman detail punya jalur ke parent.
- [ ] Login/logout tidak menyisakan halaman terproteksi.
- [ ] Grup selesai tetap bisa dilihat.
- [ ] Tagihan tanpa rekening penerima → CTA "Minta penerima menambah rekening" / pilih rekening lain.
