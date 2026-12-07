import test from "node:test";
import assert from "node:assert/strict";
import { formatRelativeTime, relativeParts } from "../js/utils/time.js";

const now = new Date("2026-12-07T12:00:00.000Z").getTime();

test("relative parts switch from seconds to minutes, hours, and days", () => {
  assert.equal(relativeParts(new Date(now - 1000).toISOString(), now).unit, "second");
  assert.equal(relativeParts(new Date(now - 59_000).toISOString(), now).unit, "second");
  assert.equal(relativeParts(new Date(now - 60_000).toISOString(), now).unit, "minute");
  assert.equal(relativeParts(new Date(now - 3_600_000).toISOString(), now).unit, "hour");
  assert.equal(relativeParts(new Date(now - 172_800_000).toISOString(), now).unit, "day");
});

test("formats Indonesian relative time with second precision", () => {
  assert.equal(formatRelativeTime(new Date(now - 1000).toISOString(), "id", now), "1 detik yang lalu");
  assert.equal(formatRelativeTime(new Date(now - 15_000).toISOString(), "id", now), "15 detik yang lalu");
  assert.equal(formatRelativeTime(new Date(now - 60_000).toISOString(), "id", now), "1 menit yang lalu");
  assert.equal(formatRelativeTime(new Date(now - 300_000).toISOString(), "id", now), "5 menit yang lalu");
  assert.equal(formatRelativeTime(new Date(now - 3_600_000).toISOString(), "id", now), "1 jam yang lalu");
  assert.equal(formatRelativeTime(new Date(now - 172_800_000).toISOString(), "id", now), "2 hari yang lalu");
});

test("formats English relative time", () => {
  assert.equal(formatRelativeTime(new Date(now - 1000).toISOString(), "en", now), "1 second ago");
  assert.equal(formatRelativeTime(new Date(now - 120_000).toISOString(), "en", now), "2 minutes ago");
});

test("invalid timestamps return an empty string", () => {
  assert.equal(formatRelativeTime("not-a-date", "id", now), "");
});
