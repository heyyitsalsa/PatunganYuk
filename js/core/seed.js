/**
 * Loads the JSON seed shipped with the app. Only used when LocalStorage is empty.
 */

export const SEED_FILES = Object.freeze({
  users: "users.json",
  groups: "groups.json",
  members: "members.json",
  invitations: "invitations.json",
  expenses: "expenses.json",
  expense_items: "expense-items.json",
  item_allocations: "item-allocations.json",
  expense_allocations: "expense-allocations.json",
  payments: "payments.json",
  bank_accounts: "bank-accounts.json",
  notifications: "notifications.json",
  activities: "activities.json",
  split_drafts: "split-drafts.json",
  password_resets: "password-resets.json",
});

export async function loadSeed(fetchImpl = globalThis.fetch) {
  if (typeof fetchImpl !== "function") throw new Error("Fetch tidak tersedia");
  const entries = await Promise.all(
    Object.entries(SEED_FILES).map(async ([collection, filename]) => {
      const url = new URL(`../../data/${filename}`, import.meta.url);
      const response = await fetchImpl(url, { cache: "no-cache" });
      if (!response.ok) {
        throw new Error(`Gagal memuat seed ${filename} (${response.status})`);
      }
      const rows = await response.json();
      if (!Array.isArray(rows)) throw new Error(`Seed ${filename} harus array`);
      return [collection, rows];
    }),
  );
  return Object.fromEntries(entries);
}
