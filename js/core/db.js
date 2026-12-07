/**
 * PatunganYuk — LocalStorage database.
 *
 * One versioned envelope keeps multi-collection writes atomic:
 *   { schemaVersion, seedVersion, seededAt, updatedAt, data: { ...collections } }
 */

import { nowIso } from "../utils/date.js";

export const DB_KEY = "pyuk.db.v1";
export const BACKUP_KEY = "pyuk.db.backup.v1";
export const SESSION_KEY = "pyuk.session.v1";
export const PREFS_KEY = "pyuk.prefs.v1";
export const SEED_META_KEY = "pyuk.seed.meta.v1";
export const SCHEMA_VERSION = 1;
export const SEED_VERSION = "2026-12-05.1";

export const COLLECTIONS = Object.freeze([
  "users",
  "groups",
  "members",
  "invitations",
  "expenses",
  "expense_items",
  "item_allocations",
  "expense_allocations",
  "payments",
  "bank_accounts",
  "notifications",
  "activities",
  "split_drafts",
  "password_resets",
]);

export class DatabaseError extends Error {
  constructor(message, code = "DB_ERROR", details = {}) {
    super(message);
    this.name = "DatabaseError";
    this.code = code;
    this.details = details;
  }
}

export class StorageQuotaError extends DatabaseError {
  constructor(details = {}) {
    super(
      "Penyimpanan perangkat penuh. Hapus beberapa foto bukti untuk melanjutkan.",
      "STORAGE_QUOTA",
      details,
    );
    this.name = "StorageQuotaError";
  }
}

export class DatabaseCorruptError extends DatabaseError {
  constructor(details = {}) {
    super(
      "Data lokal tidak dapat dibaca. Muat ulang aplikasi atau pulihkan dari cadangan.",
      "DB_CORRUPT",
      details,
    );
    this.name = "DatabaseCorruptError";
  }
}

export function createEmptyData() {
  return Object.fromEntries(COLLECTIONS.map((name) => [name, []]));
}

export function createEnvelope(data, { now = nowIso(), seedVersion = SEED_VERSION } = {}) {
  return {
    schemaVersion: SCHEMA_VERSION,
    seedVersion,
    seededAt: now,
    updatedAt: now,
    data: { ...createEmptyData(), ...data },
  };
}

export function validateEnvelope(envelope) {
  if (!envelope || typeof envelope !== "object") {
    throw new DatabaseCorruptError({ reason: "envelope bukan object" });
  }
  if (!Number.isInteger(envelope.schemaVersion) || envelope.schemaVersion < 1) {
    throw new DatabaseCorruptError({ reason: "schemaVersion tidak valid" });
  }
  if (envelope.schemaVersion > SCHEMA_VERSION) {
    throw new DatabaseError(
      "Data dibuat oleh versi aplikasi yang lebih baru. Perbarui aplikasi atau ekspor data.",
      "DB_VERSION_NEWER",
      { found: envelope.schemaVersion, supported: SCHEMA_VERSION },
    );
  }
  if (!envelope.data || typeof envelope.data !== "object") {
    throw new DatabaseCorruptError({ reason: "data tidak ada" });
  }
  for (const name of COLLECTIONS) {
    if (!Array.isArray(envelope.data[name])) {
      throw new DatabaseCorruptError({ reason: `koleksi ${name} bukan array` });
    }
    const ids = new Set();
    for (const row of envelope.data[name]) {
      if (!row || typeof row.id !== "string") {
        throw new DatabaseCorruptError({ reason: `record tanpa id di ${name}` });
      }
      if (ids.has(row.id)) {
        throw new DatabaseCorruptError({ reason: `id duplikat ${row.id} di ${name}` });
      }
      ids.add(row.id);
    }
  }
  return true;
}

const MIGRATIONS = {
  // 2: (envelope) => { ...; envelope.schemaVersion = 2; return envelope; },
};

function migrate(envelope) {
  let current = envelope;
  while (current.schemaVersion < SCHEMA_VERSION) {
    const next = current.schemaVersion + 1;
    const migration = MIGRATIONS[next];
    if (!migration) {
      throw new DatabaseError(`Migrasi ke versi ${next} belum tersedia`, "MIGRATION_MISSING");
    }
    current = migration(current);
  }
  return current;
}

function isQuotaError(error) {
  return (
    error &&
    (error.name === "QuotaExceededError" ||
      error.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
      error.code === 22 ||
      error.code === 1014)
  );
}

const SYNC_CHANNEL = "pyuk.sync.v1";

export class Database {
  constructor({ storage = globalThis.localStorage, seedProvider, now = nowIso } = {}) {
    if (!storage) throw new DatabaseError("Storage tidak tersedia", "NO_STORAGE");
    this.storage = storage;
    this.seedProvider = seedProvider;
    this.now = now;
    this.envelope = null;
    this.lastRaw = null;
    this.listeners = new Set();
    this.channel = null;
    this.senderId = Math.random().toString(36).slice(2);
    this._setupSync();
  }

  _setupSync() {
    try {
      if (!globalThis.window || !globalThis.localStorage || this.storage !== globalThis.localStorage) return;
      globalThis.window.addEventListener("storage", (event) => {
        if (event.key === DB_KEY || event.key === null) {
          this.reloadFromStorage();
        }
      });
      if (typeof globalThis.BroadcastChannel === "function") {
        this.channel = new globalThis.BroadcastChannel(SYNC_CHANNEL);
        this.channel.addEventListener("message", (event) => {
          if (event.data?.type === "db-updated" && event.data.senderId !== this.senderId) {
            this.reloadFromStorage();
          }
        });
      }
    } catch {
      // Ignore sync errors in restricted environments.
    }
  }

  subscribe(listener) {
    if (typeof listener !== "function") return () => {};
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  _notify(source = "local") {
    for (const listener of this.listeners) {
      try {
        listener(this, source);
      } catch {
        // Keep other listeners running.
      }
    }
  }

  reloadFromStorage() {
    const raw = this.storage.getItem(DB_KEY);
    if (!raw || raw === this.lastRaw) return false;
    try {
      const parsed = JSON.parse(raw);
      validateEnvelope(parsed);
      const migrated = migrate(parsed);
      this.envelope = migrated;
      this.lastRaw = raw;
      this._notify("external");
      return true;
    } catch {
      return false;
    }
  }

  get data() {
    if (!this.envelope) throw new DatabaseError("Database belum diinisialisasi", "NOT_READY");
    return this.envelope.data;
  }

  get seedMeta() {
    return {
      seedVersion: this.envelope?.seedVersion ?? null,
      seededAt: this.envelope?.seededAt ?? null,
      updatedAt: this.envelope?.updatedAt ?? null,
      schemaVersion: this.envelope?.schemaVersion ?? null,
    };
  }

  async init() {
    const raw = this.storage.getItem(DB_KEY);

    if (!raw) {
      await this.seed();
      return this;
    }

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      this.backupCorrupt(raw);
      throw new DatabaseCorruptError({ cause: error.message });
    }

    validateEnvelope(parsed);
    const migrated = migrate(parsed);
    this.envelope = migrated;
    this.lastRaw = raw;

    if (migrated.schemaVersion !== parsed.schemaVersion) {
      this.storage.setItem(BACKUP_KEY, raw);
      this.save();
    }
    return this;
  }

  async seed() {
    if (typeof this.seedProvider !== "function") {
      throw new DatabaseError("Seed provider belum dikonfigurasi", "NO_SEED");
    }
    const seedData = await this.seedProvider();
    const envelope = createEnvelope(seedData, { now: this.now() });
    validateEnvelope(envelope);
    this.envelope = envelope;
    this.save();
    this.storage.setItem(
      SEED_META_KEY,
      JSON.stringify({ seededAt: envelope.seededAt, seedVersion: envelope.seedVersion }),
    );
    return this;
  }

  backupCorrupt(raw) {
    try {
      this.storage.setItem(BACKUP_KEY, raw);
    } catch {
      // best effort only
    }
  }

  save() {
    if (!this.envelope) throw new DatabaseError("Database belum diinisialisasi", "NOT_READY");
    this.envelope.updatedAt = this.now();
    validateEnvelope(this.envelope);
    const raw = JSON.stringify(this.envelope);
    try {
      this.storage.setItem(DB_KEY, raw);
      this.lastRaw = raw;
      this._notify("local");
      this.channel?.postMessage({
        type: "db-updated",
        updatedAt: this.envelope.updatedAt,
        senderId: this.senderId,
      });
    } catch (error) {
      if (isQuotaError(error)) throw new StorageQuotaError({ bytes: raw.length });
      throw new DatabaseError("Gagal menyimpan data", "WRITE_FAILED", { cause: error.message });
    }
    return this.envelope;
  }

  /**
   * Runs a mutation atomically. The mutator receives a deep clone; if it throws,
   * the in-memory database is left untouched.
   */
  transaction(mutator) {
    if (typeof mutator !== "function") throw new TypeError("mutator harus function");
    const snapshot = structuredClone(this.envelope);
    const draft = structuredClone(this.envelope);
    const result = mutator(draft.data, draft);
    validateEnvelope(draft);
    this.envelope = draft;
    try {
      this.save();
    } catch (error) {
      this.envelope = snapshot;
      throw error;
    }
    return result;
  }

  find(collection, id) {
    return this.data[collection]?.find((row) => row.id === id) ?? null;
  }

  insert(collection, record) {
    return this.transaction((data) => {
      if (!data[collection]) throw new DatabaseError(`Koleksi ${collection} tidak ada`);
      if (data[collection].some((row) => row.id === record.id)) {
        throw new DatabaseError(`ID ${record.id} sudah ada`, "DUPLICATE_ID");
      }
      data[collection].push(record);
      return record;
    });
  }

  update(collection, id, patch) {
    return this.transaction((data) => {
      const row = data[collection]?.find((item) => item.id === id);
      if (!row) throw new DatabaseError(`Data ${id} tidak ditemukan`, "NOT_FOUND");
      Object.assign(row, patch, { updatedAt: this.now() });
      return row;
    });
  }

  remove(collection, id) {
    return this.transaction((data) => {
      const index = data[collection]?.findIndex((item) => item.id === id) ?? -1;
      if (index < 0) throw new DatabaseError(`Data ${id} tidak ditemukan`, "NOT_FOUND");
      return data[collection].splice(index, 1)[0];
    });
  }

  findUserByEmail(email) {
    const needle = String(email ?? "").trim().toLowerCase();
    return this.data.users.find((user) => user.email.toLowerCase() === needle) ?? null;
  }

  reset() {
    this.storage.removeItem(DB_KEY);
    this.storage.removeItem(BACKUP_KEY);
    this.storage.removeItem(SEED_META_KEY);
    this.storage.removeItem(SESSION_KEY);
    this.storage.removeItem(PREFS_KEY);
    this.envelope = null;
    this.lastRaw = null;
    return this.seed();
  }
}

export function validateReferences(data) {
  const ids = (collection) => new Set(data[collection].map((row) => row.id));
  const users = ids("users");
  const groups = ids("groups");
  const members = ids("members");
  const expenses = ids("expenses");
  const items = ids("expense_items");
  const allocations = ids("expense_allocations");
  const payments = ids("payments");

  const errors = [];
  const check = (condition, message) => {
    if (!condition) errors.push(message);
  };

  for (const member of data.members) {
    check(groups.has(member.groupId), `member ${member.id}: group tidak ada`);
    check(users.has(member.userId), `member ${member.id}: user tidak ada`);
  }
  for (const invitation of data.invitations) {
    check(groups.has(invitation.groupId), `invitation ${invitation.id}: group tidak ada`);
    check(users.has(invitation.inviterId), `invitation ${invitation.id}: inviter tidak ada`);
    check(users.has(invitation.inviteeUserId), `invitation ${invitation.id}: invitee tidak ada`);
  }
  for (const group of data.groups) {
    check(users.has(group.ownerId), `group ${group.id}: owner tidak ada`);
  }
  for (const expense of data.expenses) {
    if (expense.groupId !== null) {
      check(groups.has(expense.groupId), `expense ${expense.id}: group tidak ada`);
    } else {
      check(expense.splitStatus === "draft", `expense ${expense.id}: grup wajib untuk pengeluaran final`);
    }
    check(users.has(expense.payerUserId), `expense ${expense.id}: payer tidak ada`);
  }
  for (const item of data.expense_items) {
    check(expenses.has(item.expenseId), `item ${item.id}: expense tidak ada`);
  }
  for (const allocation of data.item_allocations) {
    check(expenses.has(allocation.expenseId), `item allocation ${allocation.id}: expense tidak ada`);
    check(items.has(allocation.itemId), `item allocation ${allocation.id}: item tidak ada`);
    check(members.has(allocation.memberId), `item allocation ${allocation.id}: member tidak ada`);
  }
  for (const bill of data.expense_allocations) {
    check(expenses.has(bill.expenseId), `bill ${bill.id}: expense tidak ada`);
    check(members.has(bill.memberId), `bill ${bill.id}: member tidak ada`);
    check(users.has(bill.payerUserId), `bill ${bill.id}: payer tidak ada`);
    if (bill.currentPaymentId) {
      check(payments.has(bill.currentPaymentId), `bill ${bill.id}: payment tidak ada`);
    }
  }
  for (const payment of data.payments) {
    check(groups.has(payment.groupId), `payment ${payment.id}: group tidak ada`);
    check(expenses.has(payment.expenseId), `payment ${payment.id}: expense tidak ada`);
    check(users.has(payment.fromUserId), `payment ${payment.id}: from user tidak ada`);
    check(users.has(payment.toUserId), `payment ${payment.id}: to user tidak ada`);
    for (const allocationId of payment.allocationIds ?? []) {
      check(allocations.has(allocationId), `payment ${payment.id}: allocation ${allocationId} tidak ada`);
    }
  }
  for (const account of data.bank_accounts) {
    check(users.has(account.userId), `bank account ${account.id}: user tidak ada`);
  }
  for (const notification of data.notifications) {
    check(users.has(notification.userId), `notification ${notification.id}: user tidak ada`);
  }
  for (const activity of data.activities) {
    check(users.has(activity.actorUserId), `activity ${activity.id}: actor tidak ada`);
  }
  return errors;
}
