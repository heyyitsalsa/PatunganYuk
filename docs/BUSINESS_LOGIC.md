# BUSINESS LOGIC — PatunganYuk

Dokumen ini adalah **spesifikasi tunggal** untuk perhitungan uang, split bill, pembayaran, dan aturan status. Implementasi wajib mengikuti dokumen ini; halaman tidak boleh menghitung ulang dengan cara berbeda.

---

## 1. Prinsip uang

1. Semua nominal adalah **integer rupiah** (`Number.isInteger`).
2. Tidak menggunakan float untuk menyimpan uang. Persentase boleh float saat input, tetapi hasilnya dibulatkan sekali menjadi integer.
3. Total selalu dihitung dari komponen, bukan diinput langsung (kecuali nominal manual per anggota).
4. Setiap operasi pembagian wajib memenuhi invariant: **jumlah bagian = total**.
5. Selisih pembulatan tidak dibiarkan; dibagikan dengan **largest remainder method**.
6. Format tampilan: `Rp1.234.567` (tanpa desimal). Input menerima `1234567`, `1.234.567`, `Rp 1.234.567`.

```js
// js/utils/money.js
export const toInt = (v) => {
  const n = Math.trunc(Number(v));
  if (!Number.isFinite(n) || n < 0) throw new RangeError("Nominal tidak valid");
  return n;
};
export const formatIDR = (n) => "Rp" + new Intl.NumberFormat("id-ID").format(n);
```

---

## 2. Largest remainder allocation

Fungsi inti yang dipakai untuk semua pembagian proporsional.

```js
/**
 * Membagi `total` (integer >= 0) menurut `weights` (integer >= 0).
 * Menghasilkan array integer yang jumlahnya TEPAT `total`.
 */
export function allocateProportional(total, weights) {
  const n = weights.length;
  const sumW = weights.reduce((a, b) => a + b, 0);

  if (total < 0) throw new RangeError("total negatif");
  if (n === 0) return [];
  if (sumW === 0) {
    // fallback: bagi rata, sisa ke indeks awal
    const base = Math.floor(total / n);
    const result = Array(n).fill(base);
    for (let i = 0; i < total - base * n; i++) result[i] += 1;
    return result;
  }

  const raw = weights.map((w) => (total * w) / sumW);
  const base = raw.map(Math.floor);
  let remainder = total - base.reduce((a, b) => a + b, 0);

  const order = raw
    .map((v, i) => ({ i, frac: v - Math.floor(v), w: weights[i] }))
    .sort((a, b) => b.frac - a.frac || b.w - a.w || a.i - b.i);

  for (let k = 0; k < remainder; k++) base[order[k % n].i] += 1;
  return base;
}
```

Catatan:
- Untuk nilai negatif (diskon), bagi nilai absolut lalu negasikan hasilnya. Jangan memanggil dengan `total < 0`.
- Tie-break deterministik: pecahan → bobot lebih besar → indeks lebih kecil.
- Uji properti: `sum(result) === total`, setiap elemen ≥ 0, selisih antar elemen ≤ 1 bila bobot sama.

Contoh: `allocateProportional(100000, [1,1,1])` → `[33334, 33333, 33333]`.

---

## 3. Perhitungan total pengeluaran

```text
subtotal = Σ (item.qty × item.unitPrice)
tax      = round(subtotal × taxRate / 100)      // jika rate dipakai
service  = round(subtotal × serviceRate / 100)
delivery = deliveryAmount
tip      = tipAmount
other    = otherAmount
discount = discountAmount
total    = subtotal + tax + service + delivery + tip + other − discount
```

Validasi:
- `subtotal > 0` untuk menyimpan pengeluaran (kecuali semua item gratis? tolak total 0).
- `discount <= subtotal + tax + service + delivery + tip + other`.
- `total > 0`.
- Semua komponen integer ≥ 0.
- Jika `taxRate` dan `taxAmount` sama-sama diisi, `taxAmount` adalah nilai final; rate hanya untuk ditampilkan. Saat rate berubah, UI menghitung ulang amount.

---

## 4. Metode A — Bagi Rata (equal)

Input: `total`, daftar `memberIds` yang dipilih (minimal 1).

```text
weights = [1,1,...,1]
amounts = allocateProportional(total, weights)
```

- Setiap anggota menerima `amounts[i]`.
- Jika total tidak habis dibagi, selisih 1 rupiah diberikan ke anggota berurutan sesuai tie-break (indeks).
- Anggota yang tidak dipilih **tidak** mendapat alokasi dan tidak muncul di tagihan.
- Payer boleh tidak dipilih; bagian payer = 0.
- Validasi: `sum(amounts) === total`.
- Anggota terpilih yang kebagian Rp0 (hanya mungkin bila total sangat kecil) tidak dibuatkan tagihan, tetapi tetap tercatat sebagai anggota pembagian.

Contoh: total Rp100.000, 3 anggota → Rp33.334, Rp33.333, Rp33.333.

---

## 5. Metode B — Nominal Khusus

Dua sub-mode yang **saling eksklusif**:

1. **Berbasis item** (`item`): pilih item + kuantitas/bobot.
2. **Manual** (`custom`): isi nominal per anggota.

`splitMethod` pada expense hanya salah satu. Jangan menjumlahkan hasil keduanya.

### 5.1 Model alokasi item

Setiap item memiliki `qty` dan `unitPrice`. Alokasi disimpan per anggota:

- **Quantity**: anggota mengambil `units` unit eksklusif.
  `amount = units × unitPrice`.
- **Shared**: beberapa anggota berbagi `units` unit dalam satu `shareGroupId`.
  Bobot `weight` menentukan porsi; biaya blok = `units × unitPrice`.

Contoh shared: Kentang (qty 1, Rp25.000) dibagi Naya & Raka, masing-masing weight 1:
`allocateProportional(25000, [1,1])` → `[12500, 12500]`.

Contoh quantity: Es Teh (qty 3, Rp10.000), Naya units 2, Raka units 1:
Naya = 20.000; Raka = 10.000.

### 5.2 Validasi item

Untuk setiap item:

```text
allocatedUnits = Σ quantity.units
               + Σ units dari setiap shareGroupId unik   // blok dihitung sekali
allocatedUnits <= item.qty
```

Setiap record `shared` dalam satu `shareGroupId` menyimpan `units` yang sama. Jangan menjumlahkan `units` per anggota, karena itu akan menghitung item yang sama dua kali.

Untuk split final (bukan draft):

```text
allocatedUnits === item.qty   // semua item wajib dialokasikan
```

Aturan tambahan:
- Anggota yang sama tidak boleh punya dua record `quantity` untuk item yang sama; gabungkan `units`.
- `units >= 1`, `weight >= 1`.
- Shared block minimal 2 anggota.
- Tidak boleh ada alokasi untuk anggota yang tidak dipilih/tidak aktif.
- Tidak boleh ada item dialokasikan dua kali melebihi stok.

### 5.3 Subtotal item per anggota

```text
itemsSubtotal[m] = Σ amount dari seluruh item_allocation milik m
```

Karena setiap item dibagi tepat, `Σ itemsSubtotal = subtotal`.

Anggota dengan `amount = 0` (tidak mengonsumsi apa pun dan tidak kena biaya) **tidak dibuatkan** `expense_allocation`, sehingga tidak memiliki tagihan. Ia tetap tercatat di `splitConfig.memberIds` untuk audit. Ini mencegah tagihan Rp0 yang membingungkan.

### 5.4 Alokasi pajak, biaya, dan diskon

Bobot = `itemsSubtotal` masing-masing anggota.

```text
extraTotal = tax + service + delivery + tip + other
extras[m]  = allocateProportional(extraTotal, itemsSubtotal[])
discount[m] = allocateProportional(discount, itemsSubtotal[])  // lalu negasikan
```

Jika semua `itemsSubtotal` nol (mis. semua item gratis), gunakan bobot `[1,1,...]` untuk anggota terpilih.

Rumus akhir:

```text
amount[m] = itemsSubtotal[m] + extras[m] − discount[m]
```

Karena `Σ itemsSubtotal = subtotal`, `Σ extras = extraTotal`, dan `Σ discount = discount`, maka:

```text
Σ amount[m] = subtotal + extraTotal − discount = total
```

**Tidak boleh** mengalokasikan pajak berdasarkan jumlah anggota (kecuali semua subtotal sama), karena itu tidak proporsional.

Contoh brief:
- Naya 50.000, Raka 30.000, Sasa 20.000; pajak 10.000.
- `allocateProportional(10000, [50000,30000,20000])` → `[5000, 3000, 2000]`.
- Hasil: 55.000, 33.000, 22.000. Total 110.000. ✅

### 5.5 Mode manual (`custom`)

- Input nominal per anggota (integer ≥ 0).
- Anggota yang tidak dipilih tidak boleh diisi > 0.
- Validasi: `Σ manualAmounts === total`.
- Tampilkan selisih real-time: `total − Σ input`.
- Tombol lanjut nonaktif selama selisih ≠ 0.
- Tidak ada alokasi item; `expense_allocations.itemsSubtotal=0`, `adjustmentsShare=0`, `amount=manualAmounts[m]`.

---

## 6. Penanggung dana (payer)

`payerUserId` adalah anggota aktif yang menalangi pengeluaran.

Untuk setiap anggota `m`:

```text
debtorUserId = member[m].userId
consumption  = amount[m]
payable      = (debtorUserId === payerUserId) ? 0 : consumption
```

- Bagian konsumsi payer tetap dihitung (masuk total dan riwayat).
- Payer tidak berutang kepada dirinya sendiri.
- `payableAmount` adalah dasar tagihan, pembayaran, progress, dan piutang.
- Payer dapat saja tidak ikut konsumsi; maka `Σ payable = total`.
- Alokasi payer dibuat dengan `status = "verified"`, `paidAmount = 0`, `currentPaymentId = null`, dan `isPayerAllocation = true` (ditampilkan sebagai "Bagian Anda — ditanggung sendiri"), sehingga tidak muncul sebagai tagihan.

Contoh brief (total 115.000, payer Raka):
| Anggota | Konsumsi | Kewajiban |
|---|---:|---:|
| Naya | 45.000 | 45.000 |
| Raka | 45.000 | 0 |
| Sasa | 25.000 | 25.000 |
| **Total** | **115.000** | **70.000** |

---

## 7. Contoh end-to-end item-based

Struk:
| Item | Qty | Harga satuan | Line total |
|---|---:|---:|---:|
| Nasi Goreng | 1 | 35.000 | 35.000 |
| Ayam Bakar | 1 | 45.000 | 45.000 |
| Es Teh | 3 | 10.000 | 30.000 |
| Kentang Goreng | 1 | 25.000 | 25.000 |
| **Subtotal** | | | **135.000** |

Pilihan:
- Naya: Nasi Goreng (1), Es Teh (2), Kentang (shared ½).
- Raka: Ayam Bakar (1), Es Teh (1), Kentang (shared ½).
- Sasa: tidak memilih item.

Item amounts:
- Nasi 35.000 → Naya.
- Ayam 45.000 → Raka.
- Es Teh 30.000 → Naya 20.000, Raka 10.000.
- Kentang 25.000 → Naya 12.500, Raka 12.500.

Subtotal:
- Naya 35.000 + 20.000 + 12.500 = 67.500
- Raka 45.000 + 10.000 + 12.500 = 67.500
- Sasa 0
- Total 135.000 ✅

Semua item teralokasi; Sasa tetap anggota terpilih tetapi tidak mengonsumsi apa pun, sehingga bagiannya Rp0. Ini valid selama total pembagian = total pengeluaran.

### 7.1 Contoh brief (tanpa kuantitas/shared)

Struk: Nasi Goreng 35.000, Ayam Bakar 45.000, Es Teh 10.000, Kentang 25.000 (total 115.000).

| Anggota | Item | Bagian |
|---|---|---:|
| Naya | Nasi Goreng + Es Teh | 45.000 |
| Raka | Ayam Bakar | 45.000 |
| Sasa | Kentang Goreng | 25.000 |
| **Total** | | **115.000** ✅ |

Jika pajak 10% = 13.500 dan diskon 5.000:
- `extras = allocate(13500, [67500,67500,0])` → `[6750,6750,0]`
- `discount = allocate(5000, [67500,67500,0])` → `[2500,2500,0]`
- Naya 71.750; Raka 71.750; Sasa 0; total 143.500 = 135.000 + 13.500 − 5.000 ✅

> Catatan: contoh brief dengan 4 item dan total 115.000 tetap didukung; contoh di atas menambahkan kuantitas 3 untuk menguji quantity + shared sekaligus.

---

## 8. Pembulatan & rupiah

- Tidak ada pembulatan per item kecuali shared block (menggunakan largest remainder dalam blok).
- Penjumlahan item per anggota memakai integer, sehingga tidak ada drift.
- `allocateProportional` menjamin total tepat.
- Uji invariant setiap kali split disimpan:
  `sum(allocations.amount) === expense.totals.total`
  `sum(allocations.payableAmount) === total − payerConsumption`
- Jika invariant gagal → blokir simpan, tampilkan error, jangan menulis DB.

---

## 9. State machine pembayaran

### 9.1 Status tagihan (`expense_allocations.status`)

```text
unpaid ──upload──> pending ──approve──> verified
                      │
                      └──reject──> rejected ──reupload──> pending
```

- `unpaid`: belum ada bukti.
- `pending`: bukti terkirim, menunggu penerima.
- `verified`: disetujui; final.
- `rejected`: ditolak dengan alasan; boleh unggah ulang.
- Alokasi payer: langsung `verified`, `paidAmount=0`.

### 9.2 Status payment (`payments.status`)

`pending → verified | rejected`. Tidak ada `unpaid` pada payment; unpaid berarti belum ada payment.

### 9.3 Submit bukti

Prasyarat:
- User adalah debitur allocation.
- Allocation `unpaid` atau `rejected`.
- Tidak ada payment `pending` lain untuk allocation tersebut.
- File valid (JPEG/PNG/WebP, ≤5 MB).
- Rekening tujuan masih milik `toUserId` (snapshot tetap dipakai).

Aksi atomik:
1. Buat `payment` status `pending`, snapshot destination, proofMediaId.
2. Set allocation `status=pending`, `currentPaymentId=payment.id`, `paidAmount=0`.
3. Activity `payment_submitted`.
4. Notifikasi ke `toUserId`.

### 9.4 Verifikasi

Hanya `toUserId` (penerima/penanggung dana) yang boleh.

Prasyarat:
- Payment `pending`.
- `reviewedBy === payment.toUserId`.
- Semua allocation masih `pending` dan `currentPaymentId === payment.id`.
- `payment.amount === Σ allocation.payableAmount`.

Aksi atomik:
1. `payment.status=verified`, `reviewedAt`, `reviewedBy`.
2. Setiap allocation: `status=verified`, `paidAmount=payableAmount`.
3. Activity `payment_approved`.
4. Notifikasi ke `fromUserId`.
5. Progress grup otomatis berubah karena selector membaca status.

### 9.5 Penolakan

Prasyarat: sama + `reason.trim().length >= 5`.

Aksi:
1. `payment.status=rejected`, reason, reviewer, reviewedAt.
2. Allocation: `status=rejected`, `paidAmount=0` (tetap `currentPaymentId` ke payment yang ditolak untuk histori).
3. Activity + notifikasi berisi alasan.
4. UI menampilkan peringatan: **"Jika dana sudah terpotong, jangan transfer ulang. Cukup unggah bukti yang benar."**

### 9.6 Unggah ulang

- Allocation `rejected` → buat payment **baru** (riwayat penolakan tetap ada).
- `resubmissionCount` = jumlah payment sebelumnya untuk allocation yang sama + 1.
- Payment lama tidak diubah.
- Allocation `currentPaymentId` = payment baru, status `pending`.

### 9.7 Anti double-counting

- Hanya allocation `verified` yang dihitung pada "sudah dibayar" dan progress.
- Payment `rejected`/`pending` tidak menambah progress.
- Satu allocation hanya memiliki satu `currentPaymentId`.
- Verifikasi idempoten: jika sudah verified, aksi ditolak (tidak menambah progress dua kali).

---

## 10. Progress & ringkasan

```text
totalTagihanGrup   = Σ allocation.payableAmount
totalTerverifikasi = Σ allocation.payableAmount WHERE status=verified
progress           = totalTerverifikasi / totalTagihanGrup × 100  (0 jika total=0)

tagihanSaya        = Σ allocation.payableAmount
                     WHERE member.userId = me AND status != verified
piutangSaya        = Σ allocation.payableAmount
                     WHERE payerUserId = me AND status != verified
                     AND member.userId != me
```

Dashboard menampilkan pemisahan status (belum, pending, ditolak) agar tidak menyesatkan. Tidak ada angka hardcoded.

---

## 11. Penyelesaian grup

Grup hanya bisa `completed` jika:

1. Tidak ada expense `splitStatus=draft`.
2. Semua allocation dengan `payableAmount > 0` berstatus `verified`.
3. Tidak ada payment `pending`.
4. Tidak ada allocation `unpaid`, `pending`, atau `rejected` dengan `payableAmount > 0`.
5. Minimal ada 1 expense (opsional; konfirmasi jika kosong).
6. User adalah owner.

Efek:
- `group.status=completed`, `completedAt=now`.
- Grup read-only: tidak bisa tambah/edit expense, split, payment baru.
- Notifikasi + activity `group_completed` ke semua anggota.
- Grup muncul di filter "Selesai".
- Pembatalan penyelesaian tidak disediakan pada v1 (mencegah inkonsistensi); dapat ditambahkan sebagai fitur terpisah.

Jika syarat gagal, tampilkan checklist yang belum terpenuhi, bukan sekadar error.

---

## 12. Izin (permission matrix)

| Aksi | Syarat |
|---|---|
| Lihat grup | anggota aktif |
| Edit grup | owner/admin |
| Undang anggota | owner/admin, bukan anggota aktif, tidak ada undangan pending |
| Hapus anggota | owner/admin; tidak boleh owner; tidak boleh jika punya tagihan belum lunas |
| Buat expense | anggota aktif, grup active |
| Edit expense | pembuat/payer/owner-admin **dan** tidak ada payment pending/verified |
| Hapus expense | pembuat/owner **dan** tidak ada payment verified/pending |
| Simpan split | pembuat/payer/owner, grup active, belum ada payment |
| Submit bukti | debitur allocation |
| Verifikasi/tolak | `toUserId` (penerima), bukan orang lain |
| Selesaikan grup | owner |
| Kelola rekening | pemilik akun |
| Reset data | user login (konfirmasi kuat) |

Aturan `canEditExpense` diimplementasikan sekali di service dan dipakai semua halaman.

---

## 13. Notifikasi otomatis

| Event | Penerima | Tipe |
|---|---|---|
| Undangan dikirim | invitee | `invitation_received` |
| Undangan diterima | inviter | `invitation_accepted` |
| Anggota bergabung | semua anggota | `member_joined` |
| Expense dibuat | anggota lain | `expense_added` |
| Split disimpan | semua anggota | `bill_created` |
| Bukti dikirim | penerima | `proof_submitted` |
| Pembayaran disetujui | pengirim | `payment_approved` |
| Pembayaran ditolak | pengirim | `payment_rejected` |
| Grup selesai | semua anggota | `group_completed` |
| Pengingat | debitur | `payment_reminder` (dipicu manual/demo) |

Aturan: jangan membuat notifikasi untuk aksi yang dilakukan sendiri, kecuali `bill_created` untuk payer? Tetap kirim ke anggota lain; aktor tidak perlu notifikasi.

Setiap notifikasi memiliki `link` yang valid. Sebelum membuat, pastikan entity masih ada; jika tidak, arahkan ke daftar terkait.

---

## 14. Edge case wajib

| Kasus | Perilaku |
|---|---|
| Total 0 | Tolak simpan; tampilkan "Total pengeluaran harus lebih dari Rp0" |
| Diskon > total | Tolak; selisih ditampilkan |
| Item belum dialokasikan semua | Blokir lanjut; tandai item |
| Qty dialokasikan > stok | Stepper dibatasi; input manual divalidasi |
| Anggota tidak dipilih tapi punya item | Tidak mungkin via UI; validasi service menolak |
| Payer tidak ikut split | Semua bagian menjadi piutang |
| Payer satu-satunya anggota | Total jadi 0 tagihan; konfirmasi/warning |
| Pembayaran ganda | Tolak jika ada pending; verified bersifat final |
| Rekening dihapus setelah payment | Snapshot tetap dipakai |
| Grup selesai lalu buka deep link | Read-only + banner |
| Data hilang/korup | Recovery screen, backup, reset |
| Multi-tab | `storage` event menyegarkan state; aksi memakai data terbaru |
| Jam berbeda | Simpan UTC, tampilkan lokal; expense date date-only |

---

## 15. Rencana unit test (Phase 08)

1. `allocateProportional` — total tepat, bobot nol, total 0, satu anggota, banyak anggota.
2. Equal split — 100.000/3, 1/3, 0 anggota (error).
3. Item quantity — Es Teh 3 unit, alokasi 2+1; over-alloc ditolak.
4. Shared item — 25.000 dibagi 2; 3 anggota; bobot tidak sama.
5. Mixed quantity + shared pada satu item.
6. Adjustments proporsional — contoh 50/30/20 + pajak 10.000.
7. Diskon — total tetap; diskon melebihi total ditolak.
8. Payer — payable 0 untuk payer; total payable benar.
9. Manual — selisih 0 valid; selisih ≠0 ditolak.
10. Payment state machine — submit, approve, reject, resubmit, double approve.
11. Progress — hanya verified dihitung.
12. Group completion — semua kombinasi status.
13. Invariant fuzz test — generate acak, pastikan total selalu sama.

Test dijalankan dengan Node test runner; hasil nyata dicatat di `TEST_REPORT.md`.
