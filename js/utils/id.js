/** PatunganYuk — ID helpers. */

const PREFIXES = new Set([
  "usr",
  "ses",
  "grp",
  "mem",
  "inv",
  "exp",
  "itm",
  "alc",
  "bil",
  "pay",
  "bnk",
  "ntf",
  "act",
  "drf",
  "rst",
  "med",
]);

export function createId(prefix = "id") {
  if (!PREFIXES.has(prefix)) {
    throw new TypeError(`Prefix ID tidak dikenal: ${prefix}`);
  }
  const uuid =
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
  return `${prefix}_${uuid.replace(/-/g, "").slice(0, 20)}`;
}

export function createSeedIdFactory(start = 1) {
  let counter = start;
  return (prefix) => {
    if (!PREFIXES.has(prefix)) throw new TypeError(`Prefix ID tidak dikenal: ${prefix}`);
    counter += 1;
    return `${prefix}_${String(counter).padStart(4, "0")}`;
  };
}

export function isId(value, prefix) {
  return typeof value === "string" && value.startsWith(`${prefix}_`);
}
