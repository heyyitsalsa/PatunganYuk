/** PatunganYuk — shared validation helpers. */

export function normalizeEmail(value) {
  return String(value ?? "").trim().toLowerCase();
}

export function isEmail(value) {
  const email = normalizeEmail(value);
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export function isPhone(value) {
  const digits = String(value ?? "").replace(/[^\d+]/g, "");
  return /^\+?\d{8,16}$/.test(digits);
}

export function validatePassword(value, { min = 6 } = {}) {
  const password = String(value ?? "");
  if (password.length < min) return { ok: false, message: `Kata sandi minimal ${min} karakter` };
  return { ok: true };
}

export function validateAccountNumber(value) {
  const digits = String(value ?? "").replace(/\s/g, "");
  if (!/^\d{6,20}$/.test(digits)) {
    return { ok: false, message: "Nomor rekening harus 6–20 digit" };
  }
  return { ok: true, value: digits };
}

export function required(value, label = "Field") {
  const text = String(value ?? "").trim();
  if (!text) return { ok: false, message: `${label} wajib diisi` };
  return { ok: true, value: text };
}

export function maxLength(value, max, label = "Field") {
  const text = String(value ?? "");
  if (text.length > max) return { ok: false, message: `${label} maksimal ${max} karakter` };
  return { ok: true, value: text };
}

export function assertValidEmail(value) {
  if (!isEmail(value)) throw new TypeError("Format email tidak valid");
  return normalizeEmail(value);
}

export function assertValidPhone(value) {
  if (value && !isPhone(value)) throw new TypeError("Format nomor telepon tidak valid");
  return value;
}
