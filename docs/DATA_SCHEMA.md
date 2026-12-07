# DATA SCHEMA — PatunganYuk

**Versi skema:** 1
**Storage:** LocalStorage (data) + IndexedDB (media)
**Status:** Final untuk Phase 01; field dapat bertambah setelah audit Figma tanpa memutus migrasi.

---

## 1. Prinsip

1. Semua entitas memiliki ID unik berprefix dan `createdAt`/`updatedAt` (ISO 8601).
2. Relasi memakai ID, bukan objek bersarang, kecuali snapshot yang memang harus dibekukan (rekening tujuan pada payment).
3. Uang adalah **integer rupiah**. Tidak ada `parseFloat` untuk nominal final.
4. Data turunan (progress, total grup, badge) **tidak disimpan**; dihitung lewat selector.
5. Satu dokumen DB agar transaksi multi-koleksi atomik.
6. Seed hanya dipakai saat database belum ada. Setelah itu LocalStorage adalah sumber kebenaran.
7. Setiap perubahan skema menaikkan `schemaVersion` dan menyediakan fungsi migrasi.

## 2. Storage keys

| Key | Isi |
|---|---|
| `pyuk.db.v1` | Envelope database (semua koleksi) |
| `pyuk.session.v1` | Sesi aktif |
| `pyuk.prefs.v1` | Preferensi pra-login: `{ language }` |
| `pyuk.seed.meta.v1` | `{ seededAt, seedVersion }` |
| IndexedDB `pyuk-media` / `files` | Blob gambar + metadata |

## 3. Envelope

```json
{
  "schemaVersion": 1,
  "seedVersion": "2026-12-05.1",
  "seededAt": "2026-12-05T08:00:00.000Z",
  "updatedAt": "2026-12-05T08:00:00.000Z",
  "data": {
    "users": [],
    "groups": [],
    "members": [],
    "invitations": [],
    "expenses": [],
    "expense_items": [],
    "item_allocations": [],
    "expense_allocations": [],
    "payments": [],
    "bank_accounts": [],
    "notifications": [],
    "activities": [],
    "split_drafts": [],
    "password_resets": []
  }
}
```

`user_settings` disimpan di dalam `users[].settings` karena selalu dibaca bersama user.

---

## 4. Entitas

### 4.1 `users`

| Field | Tipe | Aturan |
|---|---|---|
| `id` | string | `usr_xxx`, unik |
| `name` | string | 2–60 karakter |
| `email` | string | unik, lowercase, format email |
| `phone` | string | fiktif, format `+62...` |
| `password` | string | **simulasi**; hanya untuk demo, bukan produksi |
| `avatarMediaId` | string \| null | referensi IndexedDB |
| `avatarColor` | string | fallback inisial |
| `settings.language` | `"id" \| "en"` | default `id` |
| `settings.notifications` | object | `{ invitations, expenses, payments, reminders }` boolean |
| `settings.currency` | `"IDR"` | tetap |
| `createdAt`, `updatedAt` | ISO string | |

```json
{
  "id": "usr_naya",
  "name": "Naya Putri",
  "email": "naya@demo.patunganyuk.id",
  "phone": "+6281200000001",
  "password": "demo123",
  "avatarMediaId": null,
  "avatarColor": "#7840B8",
  "settings": {
    "language": "id",
    "notifications": { "invitations": true, "expenses": true, "payments": true, "reminders": true },
    "currency": "IDR"
  },
  "createdAt": "2026-11-01T03:00:00.000Z",
  "updatedAt": "2026-11-01T03:00:00.000Z"
}
```

### 4.2 `sessions` (disimpan terpisah, bukan di DB)

```json
{
  "id": "ses_xxx",
  "userId": "usr_naya",
  "createdAt": "2026-12-05T08:00:00.000Z",
  "expiresAt": "2026-12-12T08:00:00.000Z"
}
```

Tidak menyimpan token sensitif. Sesi kedaluwarsa → redirect sign-in.

### 4.3 `groups`

| Field | Tipe | Aturan |
|---|---|---|
| `id` | string | `grp_xxx` |
| `name` | string | 2–60 |
| `description` | string | ≤200, boleh kosong |
| `color` | string | token/hex dari palet |
| `icon` | string | nama ikon Lucide |
| `currency` | `"IDR"` | |
| `ownerId` | string | `users.id` |
| `status` | `"active" \| "completed"` | |
| `createdAt`, `updatedAt` | ISO | |
| `completedAt` | ISO \| null | wajib jika completed |

Aturan: grup `completed` bersifat read-only untuk transaksi baru.

### 4.4 `members`

| Field | Tipe | Aturan |
|---|---|---|
| `id` | string | `mem_xxx` |
| `groupId` | string | FK groups |
| `userId` | string | FK users |
| `role` | `"owner" \| "admin" \| "member"` | satu owner per grup |
| `status` | `"active" \| "left"` | |
| `joinedAt` | ISO | |
| `invitedBy` | string \| null | FK users |

Constraint: `(groupId, userId)` unik; hanya anggota `active` yang boleh menerima alokasi baru.

### 4.5 `invitations`

| Field | Tipe | Aturan |
|---|---|---|
| `id` | string | `inv_xxx` |
| `groupId`, `inviterId` | string | FK |
| `inviteeUserId` | string | FK users (simulasi, bukan email bebas) |
| `inviteeEmail` | string | sinkron dengan user |
| `status` | `"pending" \| "accepted" \| "declined" \| "expired"` | |
| `createdAt`, `respondedAt` | ISO | |
| `note` | string | opsional |

Constraint: satu undangan `pending` per `(groupId, inviteeUserId)`.

### 4.6 `expenses`

| Field | Tipe | Aturan |
|---|---|---|
| `id` | string | `exp_xxx` |
| `groupId` | string | FK |
| `title` | string | 2–80 |
| `category` | string | `food`, `transport`, `stay`, `activity`, `shopping`, `other` |
| `date` | `YYYY-MM-DD` | tidak di masa depan ekstrem |
| `payerUserId` | string | anggota aktif; penanggung dana |
| `createdBy` | string | FK users |
| `source` | `"manual" \| "ocr"` | |
| `receiptMediaId` | string \| null | IndexedDB |
| `items` | — | dinormalisasi ke `expense_items` |
| `adjustments` | object | lihat di bawah |
| `totals` | object | cache hasil hitung, wajib konsisten |
| `splitMethod` | `"equal" \| "custom" \| "item"` | |
| `splitStatus` | `"draft" \| "final"` | hanya `final` yang membuat tagihan |
| `splitConfig` | object | `{ memberIds, manualAmounts }` untuk audit |
| `note` | string | ≤300 |
| `deletedAt` | ISO \| null | soft delete |
| `createdAt`, `updatedAt` | ISO | |

**adjustments:**

```json
{
  "taxRate": 10,
  "taxAmount": 10000,
  "serviceRate": 0,
  "serviceAmount": 0,
  "deliveryAmount": 0,
  "tipAmount": 0,
  "discountAmount": 5000,
  "otherAmount": 0,
  "otherLabel": ""
}
```

- `*Rate` dalam persen (0–100), dipakai saat input.
- `*Amount` adalah nilai final integer yang dipakai perhitungan.
- Diskon tidak boleh melebihi subtotal + biaya lain.

**totals:**

```json
{
  "subtotal": 115000,
  "tax": 10000,
  "service": 0,
  "delivery": 0,
  "tip": 0,
  "discount": 5000,
  "other": 0,
  "total": 120000
}
```

Invariant: `total = subtotal + tax + service + delivery + tip + other - discount` dan `total >= 0`.

### 4.7 `expense_items`

| Field | Tipe | Aturan |
|---|---|---|
| `id` | string | `itm_xxx` |
| `expenseId`, `groupId` | string | FK |
| `name` | string | 1–60 |
| `qty` | integer | ≥1 |
| `unitPrice` | integer | ≥0 |
| `lineTotal` | integer | `qty * unitPrice` |
| `category` | string | opsional |
| `note` | string | opsional |
| `position` | integer | urutan tampilan |

### 4.8 `item_allocations`

| Field | Tipe | Aturan |
|---|---|---|
| `id` | string | `alc_xxx` |
| `expenseId`, `itemId`, `groupId` | string | FK |
| `memberId` | string | FK members |
| `mode` | `"quantity" \| "shared"` | |
| `units` | integer | jumlah unit yang dicakup; ≥1 |
| `weight` | integer | hanya `shared`; ≥1 |
| `shareGroupId` | string \| null | hanya `shared`; mengelompokkan satu blok berbagi |
| `amount` | integer | hasil alokasi konsumsi |
| `createdAt` | ISO | |

Aturan:
- `mode=quantity`: `units` adalah unit eksklusif anggota; `weight=1`, `shareGroupId=null`; `amount = units * unitPrice`.
- `mode=shared`: semua record dengan `shareGroupId` sama merupakan **satu blok**. Setiap record menyimpan `units` yang **sama** (jumlah unit blok). Unit dihitung **sekali per `shareGroupId`**, bukan dijumlahkan per anggota. `amount` dihitung proporsional bobot, dengan largest remainder agar total blok = `units * unitPrice`.
- Total unit teralokasi per item:

```text
Σ quantity.units + Σ units(per shareGroupId unik) ≤ item.qty
```

- Satu anggota tidak boleh memiliki dua record quantity untuk item yang sama (gabungkan units).

### 4.9 `expense_allocations` (tagihan)

| Field | Tipe | Aturan |
|---|---|---|
| `id` | string | `bil_xxx` |
| `expenseId`, `groupId`, `memberId` | string | FK |
| `payerUserId` | string | snapshot kreditor |
| `itemsSubtotal` | integer | porsi subtotal item |
| `adjustmentsShare` | integer | porsi pajak/service/ongkir/tip/other |
| `discountShare` | integer | porsi diskon (negatif saat display) |
| `amount` | integer | total konsumsi |
| `payableAmount` | integer | 0 jika `member.userId == payerUserId` |
| `isPayerAllocation` | boolean | true jika `member.userId === payerUserId`; alokasi ini langsung `verified` dengan `paidAmount=0` dan tidak tampil sebagai tagihan |
| `status` | `"unpaid" \| "pending" \| "verified" \| "rejected"` | |
| `currentPaymentId` | string \| null | payment terakhir |
| `paidAmount` | integer | 0 sampai verified |
| `createdAt`, `updatedAt` | ISO | |

Invariant:
- `amount = itemsSubtotal + adjustmentsShare - discountShare`
- `sum(amount) = expense.totals.total`
- `payableAmount = (debtorUserId === payerUserId) ? 0 : amount`
- `sum(payableAmount) = total - konsumsi payer`
- Satu allocation per `(expenseId, memberId)`.
- Allocation hanya dibuat untuk anggota dengan `amount > 0`; anggota berbagian Rp0 tidak memiliki tagihan.

### 4.10 `payments`

| Field | Tipe | Aturan |
|---|---|---|
| `id` | string | `pay_xxx` |
| `groupId`, `expenseId` | string | FK |
| `allocationIds` | string[] | minimal 1, semua milik expense & debtor sama |
| `fromUserId`, `toUserId` | string | pengirim & penerima |
| `amount` | integer | = jumlah `payableAmount` allocation |
| `destination` | object | snapshot rekening |
| `proofMediaId` | string \| null | IndexedDB |
| `status` | `"pending" \| "verified" \| "rejected"` | |
| `submittedAt`, `reviewedAt` | ISO \| null | |
| `reviewedBy` | string \| null | harus `toUserId` |
| `rejectionReason` | string \| null | wajib jika rejected |
| `resubmissionCount` | integer | ≥0 |
| `transferRef` | string | referensi fiktif |
| `createdAt`, `updatedAt` | ISO | |

**destination snapshot:**

```json
{
  "bankAccountId": "bnk_xxx",
  "bankName": "Bank Nusantara",
  "accountNumber": "1234567890",
  "accountHolder": "Naya Putri"
}
```

Snapshot mencegah perubahan rekening mengubah histori.

State machine ada di `BUSINESS_LOGIC.md`. Payment `verified` tidak boleh diubah lagi.

### 4.11 `bank_accounts`

| Field | Tipe | Aturan |
|---|---|---|
| `id` | string | `bnk_xxx` |
| `userId` | string | FK |
| `bankCode`, `bankName` | string | bank fiktif |
| `accountNumber` | string | 6–20 digit, fiktif |
| `accountHolder` | string | 2–60 |
| `isPrimary` | boolean | maksimal satu per user |
| `createdAt`, `updatedAt` | ISO | |
| `deletedAt` | ISO \| null | soft delete |

### 4.12 `notifications`

| Field | Tipe | Aturan |
|---|---|---|
| `id` | string | `ntf_xxx` |
| `userId` | string | penerima |
| `type` | enum | lihat di bawah |
| `titleKey`, `bodyKey` | string | key i18n |
| `params` | object | interpolasi (nama, nominal, grup) |
| `title`, `body` | string | snapshot fallback |
| `link` | object | `{ page, id }` |
| `groupId`, `entityId` | string \| null | deep link |
| `isRead` | boolean | |
| `actorUserId` | string \| null | pemicu |
| `createdAt` | ISO | |

Tipe: `invitation_received`, `invitation_accepted`, `expense_added`, `bill_created`, `payment_reminder`, `proof_submitted`, `payment_approved`, `payment_rejected`, `member_joined`, `group_completed`.

### 4.13 `activities`

| Field | Tipe | Aturan |
|---|---|---|
| `id` | string | `act_xxx` |
| `groupId` | string \| null | |
| `actorUserId` | string | |
| `type` | string | aksi (lihat bawah) |
| `entityType`, `entityId` | string | |
| `summaryKey` | string | i18n |
| `params` | object | |
| `createdAt` | ISO | |

Aksi: `group_created`, `group_updated`, `member_joined`, `member_removed`, `expense_created`, `expense_updated`, `expense_deleted`, `split_saved`, `payment_submitted`, `payment_approved`, `payment_rejected`, `group_completed`.

### 4.14 `split_drafts`

Menyimpan draft pilihan split agar tidak hilang saat pindah halaman.

| Field | Tipe |
|---|---|
| `id` | string (`drf_xxx`) |
| `expenseId`, `userId` | string |
| `method` | `"equal" \| "custom" \| "item"` |
| `selectedMemberIds` | string[] |
| `manualAmounts` | `{ [memberId]: number }` |
| `itemSelections` | `{ [itemId]: { mode, units, weights } }` |
| `updatedAt` | ISO |

Unik per `(expenseId, userId)`. Dihapus setelah split disimpan atau expense dihapus.

### 4.15 `password_resets`

| Field | Tipe |
|---|---|
| `id` | `rst_xxx` |
| `userId` | string |
| `token` | string (simulasi) |
| `expiresAt` | ISO |
| `usedAt` | ISO \| null |

---

## 5. Relasi

```text
users 1─n members n─1 groups
users 1─n bank_accounts
users 1─n notifications
groups 1─n invitations
groups 1─n expenses 1─n expense_items 1─n item_allocations
expenses 1─n expense_allocations n─1 members
expense_allocations n─1 payments (currentPaymentId)
payments n─1 users (from/to)
groups 1─n activities
users 1─n split_drafts n─1 expenses
```

## 6. Derived selectors (tidak disimpan)

| Nilai | Rumus |
|---|---|
| Total pengeluaran grup | `sum(expense.totals.total)` untuk expense non-deleted |
| Tagihan saya | `sum(expense_allocations.payableAmount)` untuk member user, status ≠ verified |
| Piutang saya | `sum(allocation.payableAmount)` untuk allocation dengan `payerUserId = me` dan status ≠ verified |
| Sudah dibayar | `sum(allocation.amount)` untuk allocation verified |
| Progress grup | `verifiedAmount / totalBillable * 100` (0 jika total 0) |
| Badge notifikasi | `count(notifications.userId = me && !isRead)` |
| Saldo/ringkasan beranda | gabungan tagihan, piutang, dan pembayaran verified |

Selector diimplementasikan sekali di `js/services/selectors.js`; tidak ada perhitungan duplikat di halaman.

## 7. Aturan validasi global

- Email unik (case-insensitive), minimal 5 karakter, ada `@` dan `.`.
- Nominal: `Number.isInteger(n) && n >= 0`; total > 0 untuk pengeluaran.
- Kuantitas item ≥1; harga satuan ≥0.
- Alokasi item tidak melebihi stok.
- `sum(allocations.amount) === totals.total` (selisih 0).
- Manual split: `sum(manualAmounts) === totals.total`.
- Equal split: setiap anggota menerima selisih maksimal 1 rupiah akibat pembulatan; total tepat.
- Pembayaran: `amount === sum(payableAmount allocationIds)`.
- Rekening: nomor hanya digit; primary unik per user.
- Undangan: tidak menduplikasi anggota aktif.

## 8. IndexedDB media

Database: `pyuk-media` versi 1. Object store: `files`, keyPath `id`.

```json
{
  "id": "med_xxx",
  "kind": "receipt" | "payment_proof" | "avatar",
  "blob": "<Blob>",
  "mime": "image/jpeg",
  "size": 123456,
  "width": 1080,
  "height": 1440,
  "ownerUserId": "usr_naya",
  "createdAt": "2026-12-05T08:00:00.000Z"
}
```

Aturan:
- Maksimal upload 5 MB; format `image/jpeg`, `image/png`, `image/webp`.
- Kompres di canvas ke maksimal 1600px sisi terpanjang sebelum simpan (kecuali avatar 512px).
- Hapus media yatim saat reset/expense dihapus.
- Object URL di-revoke setelah tidak dipakai.

## 9. Seed data plan

File di `data/` dipecah agar mudah dibaca, lalu digabung oleh `js/core/seed.js`:

| File | Isi |
|---|---|
| `users.json` | 5 user demo (Naya, Raka, Sasa, Bima, Dewi) |
| `groups.json` | 3 grup: aktif dengan progres, aktif baru, selesai |
| `members.json` | keanggotaan + role |
| `invitations.json` | 1 undangan pending |
| `expenses.json` | 6 pengeluaran (manual, OCR, item-based, equal, custom, draft) |
| `expense-items.json` | item per pengeluaran, termasuk contoh Nasi Goreng/Ayam Bakar/Es Teh/Kentang |
| `item-allocations.json` | alokasi item, termasuk shared dan quantity |
| `expense-allocations.json` | tagihan per anggota |
| `payments.json` | 10 pembayaran: pending, verified, rejected |
| `bank-accounts.json` | 2 rekening per user utama (fiktif) |
| `notifications.json` | 13 notifikasi beragam status baca |
| `activities.json` | jejak aksi kronologis |

Skenario seed wajib memungkinkan pengujian:

1. Login sebagai Naya (kreditor) → melihat bukti pending → setujui/tolak.
2. Login sebagai Raka (debitur) → melihat tagihan ditolak → unggah ulang.
3. Grup dengan item shared (Kentang) dan quantity (Es Teh 3 unit).
4. Grup selesai dengan semua pembayaran verified.
5. Undangan pending untuk user lain.

Angka seed dihasilkan oleh `scripts/generate-seed.mjs` memakai split engine yang sama, lalu disimpan sebagai JSON. Jalankan `npm run seed` untuk regenerasi. Integritasnya diverifikasi oleh `tests/seed-integrity.test.js` (total tagihan, item allocation, pembayaran, grup selesai, referensi).

## 10. Migrasi

```js
const MIGRATIONS = {
  1: (db) => db, // baseline
  // 2: (db) => { ...; db.schemaVersion = 2; return db; }
};
```

- Baca `schemaVersion`; jalankan migrasi berurutan; simpan sekali.
- Jika versi lebih baru dari aplikasi → tampilkan error "Data dibuat oleh versi lebih baru" + opsi ekspor/reset.
- Backup otomatis satu versi terakhir di `pyuk.db.backup.v1` sebelum migrasi.
- Jangan pernah menghapus data user tanpa konfirmasi.

## 11. Reset data

`resetDatabase()`:

1. Confirmation modal (ketik `RESET` untuk konfirmasi kuat).
2. Hapus `pyuk.db.v1`, `pyuk.session.v1`, `pyuk.prefs.v1`, `pyuk.seed.meta.v1`, backup.
3. Hapus database IndexedDB `pyuk-media`.
4. Muat ulang seed, buat sesi demo opsional, redirect ke sign-in/landing.
5. Toast sukses.

## 12. Kapasitas & error

- Perkiraan 1 grup + 50 pengeluaran + 200 allocation ≈ 150–400 KB JSON.
- Batas aman internal: 3.5 MB. Jika mendekati, tampilkan peringatan dan tawarkan reset/ekspor.
- `QuotaExceededError` → rollback state in-memory, toast error, sarankan hapus media.
- JSON korup → tampilkan recovery screen: coba backup, unduh data mentah, reset.
