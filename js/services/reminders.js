import { createId } from "../utils/id.js";

const DEDUPE_WINDOW_MS = 10 * 60 * 1000;

/**
 * Sends payment reminders to selected group members (or every member with an
 * outstanding bill). Duplicate reminders within 10 minutes are skipped.
 */
export function sendPaymentReminders(db, { groupId, actorUserId, memberIds = null, now = new Date().toISOString() }) {
  const group = db.find("groups", groupId);
  if (!group) throw new Error("Grup tidak ditemukan.");
  const actor = db.find("users", actorUserId);
  const wantedMembers = memberIds ? new Set(memberIds) : null;
  const bills = db.data.expense_allocations.filter(
    (bill) => bill.groupId === groupId && bill.payableAmount > 0 && ["unpaid", "rejected"].includes(bill.status),
  );
  const memberIdsWithDebt = new Set(bills.map((bill) => bill.memberId));
  const members = db.data.members.filter(
    (member) =>
      member.groupId === groupId &&
      member.status === "active" &&
      member.userId !== actorUserId &&
      memberIdsWithDebt.has(member.id) &&
      (!wantedMembers || wantedMembers.has(member.id)),
  );

  const created = [];
  const skipped = [];
  const nowMs = new Date(now).getTime();

  db.transaction((data) => {
    for (const member of members) {
      const user = data.users.find((row) => row.id === member.userId);
      if (!user) continue;
      const recent = data.notifications.some((notification) => {
        if (
          notification.type !== "payment_reminder" ||
          notification.userId !== user.id ||
          notification.groupId !== groupId
        ) return false;
        const createdAt = new Date(notification.createdAt).getTime();
        return Number.isFinite(createdAt) && nowMs - createdAt < DEDUPE_WINDOW_MS;
      });
      if (recent) {
        skipped.push(user.id);
        continue;
      }
      data.notifications.push({
        id: createId("ntf"),
        userId: user.id,
        type: "payment_reminder",
        titleKey: "payment_reminder",
        bodyKey: "payment_reminder_body",
        params: {},
        title: "Pengingat pembayaran",
        body: `${actor?.name ?? "Anggota"} mengingatkanmu untuk menyelesaikan pembayaran di ${group.name}.`,
        link: { page: "payments/index", id: null },
        groupId,
        entityId: groupId,
        isRead: false,
        actorUserId,
        createdAt: now,
      });
      created.push(user.id);
    }

    if (created.length) {
      data.activities.push({
        id: createId("act"),
        groupId,
        actorUserId,
        type: "payment_reminder_sent",
        entityType: "group",
        entityId: groupId,
        summaryKey: "activity_payment_reminder_sent",
        params: { count: created.length },
        createdAt: now,
      });
    }
  });

  return { created, skipped, eligible: members.length };
}
