/** PatunganYuk — date helpers. Dates are stored as ISO strings (UTC) or YYYY-MM-DD for expense dates. */

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

export function nowIso() {
  return new Date().toISOString();
}

export function todayIso() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

export function isDateOnly(value) {
  if (typeof value !== "string" || !DATE_ONLY.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function parseDateOnly(value) {
  if (!isDateOnly(value)) throw new TypeError("Tanggal tidak valid");
  return new Date(`${value}T00:00:00Z`);
}

export function formatDateID(value, { withYear = true } = {}) {
  const date = typeof value === "string" && DATE_ONLY.test(value)
    ? parseDateOnly(value)
    : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
  }).format(date);
}

export function formatDateTimeID(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function addDays(value, days) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new TypeError("Tanggal tidak valid");
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString();
}

export function daysBetween(a, b) {
  const start = new Date(a).getTime();
  const end = new Date(b).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) throw new TypeError("Tanggal tidak valid");
  return Math.round((end - start) / 86_400_000);
}
