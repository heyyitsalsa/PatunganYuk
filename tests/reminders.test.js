import test from "node:test";
import assert from "node:assert/strict";
import { sendPaymentReminders } from "../js/services/reminders.js";

function makeDb() {
  const data = {
    groups: [{ id: "grp_1", name: "Grup Uji", ownerId: "usr_actor" }],
    users: [
      { id: "usr_actor", name: "Naya" },
      { id: "usr_1", name: "Raka" },
      { id: "usr_2", name: "Sasa" },
    ],
    members: [
      { id: "mem_actor", groupId: "grp_1", userId: "usr_actor", status: "active" },
      { id: "mem_1", groupId: "grp_1", userId: "usr_1", status: "active" },
      { id: "mem_2", groupId: "grp_1", userId: "usr_2", status: "active" },
    ],
    expense_allocations: [
      { id: "bil_1", groupId: "grp_1", memberId: "mem_1", status: "unpaid", payableAmount: 10000 },
      { id: "bil_2", groupId: "grp_1", memberId: "mem_2", status: "rejected", payableAmount: 20000 },
    ],
    notifications: [],
    activities: [],
  };
  return {
    data,
    find(collection, id) {
      return data[collection]?.find((row) => row.id === id) ?? null;
    },
    transaction(mutator) {
      return mutator(data);
    },
  };
}

test("sends one reminder per debtor and records an activity", () => {
  const db = makeDb();
  const now = "2026-12-07T12:00:00.000Z";
  const result = sendPaymentReminders(db, { groupId: "grp_1", actorUserId: "usr_actor", now });
  assert.equal(result.created.length, 2);
  assert.equal(db.data.notifications.length, 2);
  assert.equal(db.data.notifications[0].type, "payment_reminder");
  assert.equal(db.data.activities.length, 1);
  assert.equal(db.data.activities[0].type, "payment_reminder_sent");
});

test("does not duplicate reminders within the dedupe window", () => {
  const db = makeDb();
  const now = "2026-12-07T12:00:00.000Z";
  sendPaymentReminders(db, { groupId: "grp_1", actorUserId: "usr_actor", now });
  const second = sendPaymentReminders(db, { groupId: "grp_1", actorUserId: "usr_actor", now });
  assert.equal(second.created.length, 0);
  assert.equal(second.skipped.length, 2);
  assert.equal(db.data.notifications.length, 2);
  assert.equal(db.data.activities.length, 1);
});

test("reminds only the selected member when memberIds is provided", () => {
  const db = makeDb();
  const result = sendPaymentReminders(db, {
    groupId: "grp_1",
    actorUserId: "usr_actor",
    memberIds: ["mem_1"],
    now: "2026-12-07T12:00:00.000Z",
  });
  assert.equal(result.created.length, 1);
  assert.equal(db.data.notifications[0].userId, "usr_1");
});
