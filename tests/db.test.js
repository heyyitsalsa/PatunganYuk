import test from "node:test";
import assert from "node:assert/strict";
import {
  BACKUP_KEY,
  DB_KEY,
  Database,
  DatabaseCorruptError,
  StorageQuotaError,
  createEmptyData,
} from "../js/core/db.js";

function makeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    dump: () => Object.fromEntries(map),
  };
}

function seedProvider() {
  return {
    users: [
      {
        id: "usr_1",
        name: "Naya",
        email: "naya@demo.patunganyuk.id",
        phone: "+6281200000001",
        password: "demo123",
        avatarMediaId: null,
        avatarColor: "#7840B8",
        settings: { language: "id", notifications: {}, currency: "IDR" },
        createdAt: "2026-12-05T00:00:00.000Z",
        updatedAt: "2026-12-05T00:00:00.000Z",
      },
    ],
  };
}

test("initializes from seed and persists", async () => {
  const storage = makeStorage();
  let calls = 0;
  const db = new Database({
    storage,
    seedProvider: async () => {
      calls += 1;
      return seedProvider();
    },
    now: () => "2026-12-05T01:00:00.000Z",
  });

  await db.init();
  assert.equal(calls, 1);
  assert.equal(db.data.users.length, 1);
  assert.ok(storage.getItem(DB_KEY));

  const second = new Database({
    storage,
    seedProvider: async () => {
      calls += 1;
      return seedProvider();
    },
  });
  await second.init();
  assert.equal(calls, 1, "seed must not run twice");
  assert.equal(second.data.users[0].name, "Naya");
});

test("transaction is atomic on error", async () => {
  const storage = makeStorage();
  const db = new Database({ storage, seedProvider });
  await db.init();

  assert.throws(() => {
    db.transaction((data) => {
      data.users[0].name = "Berubah";
      throw new Error("boom");
    });
  }, /boom/);

  assert.equal(db.data.users[0].name, "Naya");
  const persisted = JSON.parse(storage.getItem(DB_KEY));
  assert.equal(persisted.data.users[0].name, "Naya");
});

test("update and remove work through transactions", async () => {
  const storage = makeStorage();
  const db = new Database({ storage, seedProvider });
  await db.init();

  db.update("users", "usr_1", { name: "Naya Putri" });
  assert.equal(db.find("users", "usr_1").name, "Naya Putri");

  db.remove("users", "usr_1");
  assert.equal(db.find("users", "usr_1"), null);
});

test("quota errors are surfaced with a human message", async () => {
  const storage = makeStorage();
  storage.setItem = () => {
    const error = new Error("quota");
    error.name = "QuotaExceededError";
    throw error;
  };
  const db = new Database({ storage, seedProvider });
  await assert.rejects(() => db.init(), (error) => {
    assert.ok(error instanceof StorageQuotaError);
    assert.match(error.message, /Penyimpanan perangkat penuh/);
    return true;
  });
});

test("corrupt JSON is backed up and reported", async () => {
  const storage = makeStorage({ [DB_KEY]: "{not-json" });
  const db = new Database({ storage, seedProvider });
  await assert.rejects(() => db.init(), (error) => {
    assert.ok(error instanceof DatabaseCorruptError);
    return true;
  });
  assert.equal(storage.getItem(BACKUP_KEY), "{not-json");
});

test("newer schema is refused", async () => {
  const envelope = {
    schemaVersion: 99,
    seedVersion: "x",
    seededAt: "x",
    updatedAt: "x",
    data: createEmptyData(),
  };
  const storage = makeStorage({ [DB_KEY]: JSON.stringify(envelope) });
  const db = new Database({ storage, seedProvider });
  await assert.rejects(() => db.init(), /versi aplikasi yang lebih baru/);
});

test("reset removes data and reseeds", async () => {
  const storage = makeStorage();
  let calls = 0;
  const db = new Database({
    storage,
    seedProvider: async () => {
      calls += 1;
      return seedProvider();
    },
  });
  await db.init();
  db.update("users", "usr_1", { name: "Sementara" });
  await db.reset();
  assert.equal(calls, 2);
  assert.equal(db.data.users[0].name, "Naya");
});
