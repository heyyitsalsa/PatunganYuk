# REAL-TIME DATA SYNC — PatunganYuk

**Tanggal:** 7 Desember 2026
**Arsitektur:** HTML/CSS/Vanilla JS + LocalStorage + IndexedDB (tanpa backend)

---

## 1. Arsitektur saat ini

Semua data aplikasi disimpan dalam satu envelope LocalStorage `pyuk.db.v1`
(`users`, `groups`, `members`, `expenses`, `expense_allocations`, `payments`,
`notifications`, `activities`, `split_drafts`, dll). Media (foto profil, struk,
bukti transfer) disimpan di IndexedDB `pyuk-media`; envelope hanya menyimpan ID
(plus `avatarDataUrl` kecil untuk foto profil agar dapat dirender sinkron).

Alur sinkronisasi:

```text
UI action
  → service / page mutation
  → Database.transaction()
  → Database.save()      (envelope LocalStorage)
  → notify("local")
      ├─ CustomEvent "pyuk:data-changed" (tab yang sama)
      └─ BroadcastChannel "pyuk-sync-v1" (tab lain, origin sama)

Tab lain menerima pesan / storage event
  → Database.reloadFromStorage()
  → notify("external")
  → CustomEvent "pyuk:data-changed"
  → halaman memanggil render ulang komponen terkait
```

Komponen pendukung:

- `js/core/db.js` — transaksi atomik, listener `subscribe()`, `reloadFromStorage()`.
- `js/core/app-data.js` — `getDb()` singleton, BroadcastChannel, storage event,
  visibility/focus refresh, helper `onDataChange()`.
- `js/core/avatar.js` / `avatar-cache.js` — satu sumber foto profil.
- `js/core/navigation.js` — route stack per tab untuk Back yang konsisten.
- `js/utils/time.js` — relative time terpusat dengan satu timer adaptif.

Halaman yang sudah reaktif terhadap perubahan data:

- Beranda (grup, ringkasan, aktivitas, notifikasi, foto profil)
- Daftar grup & undangan
- Detail grup & halaman selesaikan grup
- Daftar tagihan & status pembayaran
- Verifikasi pembayaran (dialihkan jika status berubah)
- Notifikasi & riwayat
- Profil

---

## 2. Cakupan sinkronisasi lokal

| Perubahan | Tab yang sama | Tab lain (origin sama) |
|---|---|---|
| Foto/informasi profil | ✅ event + render | ✅ BroadcastChannel/storage |
| Grup & keanggotaan | ✅ | ✅ |
| Undangan | ✅ | ✅ |
| Pengeluaran & pembagian | ✅ | ✅ |
| Tagihan | ✅ | ✅ |
| Pembayaran & bukti | ✅ (media IndexedDB) | ✅ metadata; media hanya di browser yang sama |
| Verifikasi | ✅ | ✅ |
| Notifikasi & aktivitas | ✅ | ✅ |
| Progress/status grup | ✅ | ✅ |
| Ringkasan Beranda | ✅ | ✅ |

---

## 3. Keterbatasan penting

1. **Tidak lintas perangkat/browser.** LocalStorage, IndexedDB, BroadcastChannel,
   dan Storage Events hanya bekerja pada origin dan profil browser yang sama.
   Raka di laptop dan Naya di HP **tidak** akan saling melihat perubahan.
2. **Session masih LocalStorage dan dibagi antar-tab.** Dua tab pada origin yang
   sama memakai sesi pengguna yang sama. Untuk mensimulasikan dua akun berbeda,
   gunakan browser/profile/private window terpisah.
3. **Last-write-wins.** Dua tab yang menulis hampir bersamaan dapat saling
   menimpa envelope; tidak ada merge/CRDT/server transaction.
4. **Media tidak disinkronkan.** Bukti transfer/struk tersimpan di IndexedDB
   browser masing-masing. Metadata dan status tersinkron, file tidak.
5. **Timer/real-time hanya selama tab aktif.** Refresh saat tab kembali aktif
   (visibility/focus) membantu, tetapi tidak ada push dari server.
6. **Kuota LocalStorage terbatas.** Foto profil disimpan sebagai data URL kecil
   (±20–40 KB) agar avatar konsisten; media besar tetap di IndexedDB.

Tidak ada klaim bahwa real-time lintas pengguna/perangkat sudah berfungsi.

---

## 4. Rekomendasi backend (belum diimplementasikan)

Migrasi backend memerlukan persetujuan eksplisit. Rekomendasi utama: **Supabase**.

| Kebutuhan | Supabase | Firebase |
|---|---|---|
| Relational split/allocations | PostgreSQL + transaksi SQL | Firestore (dokumen, perlu denormalisasi) |
| Auth | Supabase Auth | Firebase Auth |
| Realtime | Postgres Changes/Realtime channels | Firestore listeners |
| Media | Storage + RLS | Cloud Storage + rules |
| Hak akses | Row Level Security berbasis `group_members` | Security Rules |
| Integritas uang | Constraint/transaction di server | Cloud Functions/transaction |

Rencana migrasi bertahap (setelah disetujui):

1. Buat schema relasional: `profiles`, `groups`, `group_members`, `expenses`,
   `expense_items`, `item_allocations`, `bills`, `payments`, `notifications`,
   `activities`, `bank_accounts`.
2. Pindahkan perhitungan split ke fungsi server/edge + validasi invariant.
3. Ganti service lokal dengan repository Supabase; pertahankan API service yang
   sudah ada agar halaman tidak perlu ditulis ulang.
4. Migrasikan media ke Storage; simpan path, bukan blob.
5. Aktifkan RLS: anggota hanya bisa membaca grupnya; verifikasi hanya payer.
6. Aktifkan realtime pada tabel yang dibutuhkan + optimistic UI.
7. Pertahankan mode demo lokal sebagai fallback eksplisit (bukan diam-diam).

Sampai migrasi disetujui, sinkronisasi lokal yang ada tetap menjadi batas
kemampuan aplikasi.
