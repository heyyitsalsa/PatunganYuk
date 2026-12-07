# DUMMY DATA — PatunganYuk

Dokumen ini hanya untuk pengujian. Data ini **tidak ditampilkan sebagai panel demo di antarmuka pengguna**. Login dilakukan melalui form Sign In biasa.

**Sumber data:** `data/*.json`
**Penyimpanan:** LocalStorage (`pyuk.db.v1`, `pyuk.session.v1`, `pyuk.prefs.v1`) + IndexedDB (`patunganyuk-media`).

---

## 1. Akun pengguna

Semua akun memakai password `demo123` (simulasi lokal). Email memakai domain `demo.patunganyuk.id`.

| ID | Nama | Email | Password | Telepon | Tanggal lahir |
|---|---|---|---|---|---|
| `usr_naya` | Naya Putri | `naya@demo.patunganyuk.id` | `demo123` | +6281200000001 | 1998-08-12 |
| `usr_raka` | Raka Pratama | `raka@demo.patunganyuk.id` | `demo123` | +6281200000002 | 1996-03-04 |
| `usr_sasa` | Sasa Amelia | `sasa@demo.patunganyuk.id` | `demo123` | +6281200000003 | 1999-11-21 |
| `usr_bima` | Bima Saputra | `bima@demo.patunganyuk.id` | `demo123` | +6281200000004 | 1995-07-17 |
| `usr_dewi` | Dewi Lestari | `dewi@demo.patunganyuk.id` | `demo123` | +6281200000005 | 1997-01-09 |
| `usr_vani` | Vani Rahma | `pani@demo.patunganyuk.id` | `demo123` | +6281200000035 | 1999-01-09 |
| `usr_fajar` | Fajar Putra | `fajarph@demo.patunganyuk.id` | `demo123` | +6285178240954 | 1999-01-09 |

Catatan: password hanya untuk simulasi. Jangan gunakan password yang sama pada akun nyata.

---

## 2. Grup, pemilik, dan anggota

| ID | Nama | Status | Pemilik | Anggota aktif | Deskripsi |
|---|---|---|---|---|---|
| `grp_kantor` | Makan Siang Kantor | aktif | Naya (owner) | Naya, Raka (admin), Sasa (member) | Patungan makan siang dan belanja tim. |
| `grp_bandung` | Trip Bandung | aktif | Naya (owner) | Naya, Bima (admin), Sasa, Dewi | Liburan akhir tahun bareng. |
| `grp_villa` | Sewa Villa Puncak | selesai | Raka (owner) | Raka, Naya, Sasa, Bima | Villa sudah lunas dan grup ditutup. |

Undangan pending:

| Grup | Pengundang | Penerima | Status |
|---|---|---|---|
| `grp_kantor` | Naya | Bima | pending |
| `grp_bandung` | Naya | Raka | pending |

### Hak akses grup

- **Owner** (`grp_kantor`/`grp_bandung`: Naya, `grp_villa`: Raka): melihat dan boleh menjalankan Selesaikan Grup, tetapi hanya jika seluruh tagihan sudah `verified`.
- **Admin** (Raka di `grp_kantor`, Bima di `grp_bandung`): bukan owner; tidak melihat/menjalankan Selesaikan Grup.
- **Member** (Sasa, Dewi): bukan owner; tidak melihat/menjalankan Selesaikan Grup.
- Validasi dilakukan di JavaScript pada halaman grup dan halaman Selesaikan Grup, bukan hanya menyembunyikan tombol.

---

## 3. Pengeluaran

| ID | Grup | Judul | Status | Total | Payer |
|---|---|---|---|---:|---|
| `exp_makan_malam` | `grp_kantor` | Makan Malam Tim | final | Rp115.000 | Naya |
| `exp_belanja` | `grp_kantor` | Belanja Bulanan | final | Rp300.000 | Raka |
| `exp_bandung` | `grp_bandung` | Makan di Bandung | final | Rp222.350 | Bima |
| `exp_kopi` | `grp_bandung` | Kopi Sore | final | Rp90.000 | Naya |
| `exp_villa` | `grp_villa` | Sewa Villa Puncak | final | Rp1.200.000 | Raka |
| `exp_draft` | `grp_kantor` | Makan Siang (draft) | draft | Rp70.000 | Naya |

---

## 4. Rekening fiktif

| Pengguna | Bank | Nomor rekening | Pemilik | Utama |
|---|---|---|---|---|
| Naya | Bank Nusantara | 1234567890 | Naya Putri | ya |
| Naya | Bank Samudra | 9876543210 | Naya Putri | tidak |
| Raka | Bank Cakrawala | 2345678901 | Raka Pratama | ya |
| Sasa | Bank Samudra | 3456789012 | Sasa Amelia | ya |
| Bima | Bank Nusantara | 4567890123 | Bima Saputra | ya |
| Dewi | Bank Cakrawala | 5678901234 | Dewi Lestari | ya |

Semua rekening fiktif. Jangan melakukan transfer nyata.

---

## 5. Status tagihan & pembayaran

| Tagihan | Pengeluaran | Anggota | Status | Nominal |
|---|---|---|---|---:|
| `bil_0001` | Makan Malam Tim | Naya | verified (payer) | 0 |
| `bil_0002` | Makan Malam Tim | Raka | pending | 45.000 |
| `bil_0003` | Makan Malam Tim | Sasa | verified | 25.000 |
| `bil_0008` | Belanja Bulanan | Naya | rejected | 100.000 |
| `bil_0009` | Belanja Bulanan | Raka | verified (payer) | 0 |
| `bil_0010` | Belanja Bulanan | Sasa | unpaid | 100.000 |
| `bil_0011` | Makan di Bandung | Naya | unpaid | 60.153 |
| `bil_0012` | Makan di Bandung | Bima | verified (payer) | 0 |
| `bil_0013` | Makan di Bandung | Sasa | pending | 59.616 |
| `bil_0014` | Makan di Bandung | Dewi | verified | 13.427 |
| `bil_0024` | Kopi Sore | Naya | verified (payer) | 0 |
| `bil_0025` | Kopi Sore | Bima | verified | 30.000 |
| `bil_0026` | Kopi Sore | Dewi | verified | 30.000 |
| `bil_0027` | Sewa Villa Puncak | Raka | verified (payer) | 0 |
| `bil_0028` | Sewa Villa Puncak | Naya | verified | 300.000 |
| `bil_0029` | Sewa Villa Puncak | Sasa | verified | 300.000 |
| `bil_0030` | Sewa Villa Puncak | Bima | verified | 300.000 |

Pembayaran:

| ID | Pengeluaran | Pengirim | Penerima | Status | Nominal |
|---|---|---|---|---|---:|
| `pay_e1_raka` | Makan Malam Tim | Raka | Naya | pending | 45.000 |
| `pay_e1_sasa` | Makan Malam Tim | Sasa | Naya | verified | 25.000 |
| `pay_e2_naya` | Belanja Bulanan | Naya | Raka | rejected | 100.000 |
| `pay_e3_sasa` | Makan di Bandung | Sasa | Bima | pending | 59.616 |
| `pay_e3_dewi` | Makan di Bandung | Dewi | Bima | verified | 13.427 |
| `pay_e4_bima` | Kopi Sore | Bima | Naya | verified | 30.000 |
| `pay_e4_dewi` | Kopi Sore | Dewi | Naya | verified | 30.000 |
| `pay_e5_naya` | Sewa Villa Puncak | Naya | Raka | verified | 300.000 |
| `pay_e5_sasa` | Sewa Villa Puncak | Sasa | Raka | verified | 300.000 |
| `pay_e5_bima` | Sewa Villa Puncak | Bima | Raka | verified | 300.000 |

---

## 6. Skenario pengujian per akun

### Naya — owner & kreditor
- Login: `naya@demo.patunganyuk.id` / `demo123`.
- Beranda menampilkan grup aktif, tagihan, piutang, dan notifikasi.
- `grp_kantor`: owner, dapat membuka Selesaikan Grup tetapi ditolak karena masih ada tagihan pending/rejected/unpaid.
- `grp_bandung`: owner, dapat membuka Selesaikan Grup tetapi belum lunas.
- Sebagai penerima: verifikasi `pay_e1_raka` (pending) atau tolak dengan alasan.
- Rekening utama: Bank Nusantara.

### Raka — admin, debitur, owner grup selesai
- Login: `raka@demo.patunganyuk.id` / `demo123`.
- `grp_kantor`: admin (bukan owner), **tidak** melihat Selesaikan Grup; membuka `groups/complete.html?id=grp_kantor` langsung harus dialihkan.
- Sebagai pengirim: `bil_0002` pending; `bil_0008` rejected → unggah ulang.
- `grp_villa`: owner grup selesai; dapat melihat histori read-only.

### Sasa — member dengan pembayaran pending
- Login: `sasa@demo.patunganyuk.id` / `demo123`.
- `grp_kantor`: member; tidak melihat Selesaikan Grup.
- `bil_0013` pending pada Trip Bandung; `bil_0003` sudah verified.
- Dapat menerima undangan/notifikasi grup.

### Bima — admin Trip Bandung & penerima pembayaran
- Login: `bima@demo.patunganyuk.id` / `demo123`.
- `grp_bandung`: admin (bukan owner), tidak melihat Selesaikan Grup.
- Penerima `pay_e3_sasa` (pending) → setujui/tolak.
- Memiliki undangan pending ke `grp_kantor`.

### Dewi — member dengan tagihan lunas
- Login: `dewi@demo.patunganyuk.id` / `demo123`.
- Tagihan Bandung dan Villa sudah verified.
- Tidak memiliki hak owner di grup mana pun.

### Vani — akun tanpa grup & tanpa rekening
- Login: `pani@demo.patunganyuk.id` / `demo123`.
- Berguna untuk menguji empty state Beranda/Grup/Riwayat dan alur pembuatan grup pertama.
- Belum memiliki rekening bank.

### Fajar — akun tanpa grup & tanpa rekening
- Login: `fajarph@demo.patunganyuk.id` / `demo123`.
- Berguna untuk menguji akun baru, undangan grup, dan empty state.
- Belum memiliki rekening bank.

---

## 7. Reset data untuk pengujian

UI pengguna **tidak** menampilkan tombol reset. Gunakan salah satu cara berikut:

1. Buka `http://localhost:5173/pages/dev/reset-data.html` (halaman utilitas, `noindex`, tidak ditautkan dari navigasi pengguna), lalu tekan **Reset data sekarang**.
2. Manual di DevTools Console:
   ```js
   localStorage.removeItem("pyuk.db.v1");
   localStorage.removeItem("pyuk.session.v1");
   localStorage.removeItem("pyuk.prefs.v1");
   indexedDB.deleteDatabase("patunganyuk-media");
   location.href = "/index.html";
   ```
3. Setelah reset, login kembali melalui form Sign In dengan akun di atas.

Reset akan mengembalikan seed `data/*.json` dan mengakhiri sesi. Media di IndexedDB dihapus; data transaksi dikembalikan ke kondisi awal.

---

## 8. Catatan simulasi

- Autentikasi, OCR, dan pembayaran adalah simulasi lokal. Tidak ada email, pembacaan struk, atau transfer uang nyata.
- Semua nama, email, nomor telepon, rekening, dan transaksi bersifat fiktif.
- Data tersimpan per browser/perangkat; tidak ada sinkronisasi.
- Login pengguna umum tetap melalui form biasa; tidak ada panel akun demo di UI.
