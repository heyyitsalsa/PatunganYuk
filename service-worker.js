/* PatunganYuk service worker — static shell + offline fallback. */
const VERSION = "v0.5.1";
const STATIC_CACHE = `pyuk-static-${VERSION}`;
const DATA_CACHE = `pyuk-data-${VERSION}`;

const PRECACHE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./offline.html",
  "./css/fonts.css",
  "./css/reset.css",
  "./css/variables.css",
  "./css/global.css",
  "./css/components.css",
  "./css/responsive.css",
  "./css/pages/landing.css",
  "./css/pages/offline.css",
  "./css/pages/styleguide.css",
  "./css/pages/auth.css",
  "./css/pages/home.css",
  "./css/pages/groups.css",
  "./css/pages/expenses.css",
  "./css/pages/split.css",
  "./css/pages/payments.css",
  "./css/pages/profile.css",
  "./css/pages/notifications.css",
  "./js/app.js",
  "./js/pages/landing.js",
  "./js/pages/styleguide.js",
  "./js/pages/auth.js",
  "./js/pages/home.js",
  "./js/pages/groups.js",
  "./js/pages/group-detail.js",
  "./js/pages/create-group.js",
  "./js/pages/invitations.js",
  "./js/pages/group-invitation.js",
  "./js/pages/group-complete.js",
  "./js/pages/expense-add.js",
  "./js/pages/select-group.js",
  "./js/pages/expense-manual.js",
  "./js/pages/ocr-capture.js",
  "./js/pages/ocr-review.js",
  "./js/pages/expense-detail.js",
  "./js/pages/split-bill.js",
  "./js/pages/split-payer.js",
  "./js/pages/payments.js",
  "./js/pages/payment-transfer.js",
  "./js/pages/payment-upload.js",
  "./js/pages/payment-confirm.js",
  "./js/pages/payment-status.js",
  "./js/pages/payment-verify.js",
  "./js/pages/payment-history.js",
  "./js/pages/notifications.js",
  "./js/pages/profile.js",
  "./js/pages/profile-edit.js",
  "./js/pages/bank-accounts.js",
  "./js/pages/bank-account-form.js",
  "./js/pages/profile-settings.js",
  "./js/pages/change-password.js",
  "./js/pages/faq.js",
  "./js/pages/privacy.js",
  "./js/components/icons.js",
  "./js/components/toast.js",
  "./js/components/modal.js",
  "./js/components/sheet.js",
  "./js/components/accordion.js",
  "./js/components/shell.js",
  "./js/core/i18n.js",
  "./js/core/navigation.js",
  "./js/core/avatar.js",
  "./js/core/avatar-cache.js",
  "./js/core/group-avatar.js",
  "./js/core/db.js",
  "./js/core/seed.js",
  "./js/core/session.js",
  "./js/core/media.js",
  "./js/core/app-data.js",
  "./js/services/auth-service.js",
  "./js/services/expense-draft.js",
  "./js/services/expense-fees.js",
  "./js/services/reminders.js",
  "./js/services/selectors.js",
  "./js/services/split-engine.js",
  "./js/services/payment-engine.js",
  "./js/utils/dom.js",
  "./js/utils/money.js",
  "./js/utils/id.js",
  "./js/utils/date.js",
  "./js/utils/date-field.js",
  "./js/utils/time.js",
  "./js/utils/validation.js",
  "./assets/fonts/plus-jakarta-sans-latin.woff2",
  "./assets/fonts/fredoka-one-latin.woff2",
  "./assets/icons/logo.png",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/icon-maskable-512.png",
  "./assets/icons/apple-touch-icon.png",
  "./assets/icons/favicon-32.png",
  "./assets/icons/favicon-48.png",
  "./assets/images/landing-hero.svg",
  "./assets/images/invite-qr.png",
  "./assets/images/receipt-demo.svg",
  "./pages/dev/styleguide.html",
  "./pages/dev/reset-data.html",
  "./pages/auth/sign-in.html",
  "./pages/auth/sign-up.html",
  "./pages/auth/forgot-password.html",
  "./pages/auth/check-email.html",
  "./pages/auth/reset-password.html",
  "./pages/home/index.html",
  "./pages/groups/index.html",
  "./pages/groups/create.html",
  "./pages/groups/detail.html",
  "./pages/groups/invitation.html",
  "./pages/groups/invitations.html",
  "./pages/groups/complete.html",
  "./pages/expenses/add.html",
  "./pages/expenses/select-group.html",
  "./pages/expenses/manual.html",
  "./pages/expenses/ocr-capture.html",
  "./pages/expenses/ocr-review.html",
  "./pages/expenses/detail.html",
  "./pages/split-bill/setup.html",
  "./pages/split-bill/payer.html",
  "./pages/payments/index.html",
  "./pages/payments/transfer.html",
  "./pages/payments/upload.html",
  "./pages/payments/confirm.html",
  "./pages/payments/status.html",
  "./pages/payments/verify.html",
  "./pages/payments/history.html",
  "./pages/notifications/index.html",
  "./pages/profile/index.html",
  "./pages/profile/edit.html",
  "./pages/profile/bank-accounts.html",
  "./pages/profile/bank-account-form.html",
  "./pages/profile/settings.html",
  "./pages/profile/change-password.html",
  "./pages/profile/faq.html",
  "./pages/profile/privacy.html",
  "./data/users.json",
  "./data/groups.json",
  "./data/members.json",
  "./data/invitations.json",
  "./data/expenses.json",
  "./data/expense-items.json",
  "./data/item-allocations.json",
  "./data/expense-allocations.json",
  "./data/payments.json",
  "./data/bank-accounts.json",
  "./data/notifications.json",
  "./data/activities.json",
  "./data/split-drafts.json",
  "./data/password-resets.json",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== STATIC_CACHE && key !== DATA_CACHE)
          .map((key) => caches.delete(key)),
      ),
    ).then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    throw new Error("Offline and not cached");
  }
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => null);
  return cached ?? (await network) ?? Response.error();
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      networkFirst(request, STATIC_CACHE).catch(async () => {
        const cache = await caches.open(STATIC_CACHE);
        return (await cache.match("./index.html")) ?? (await cache.match("./offline.html")) ?? Response.error();
      }),
    );
    return;
  }

  if (url.pathname.includes("/data/") && url.pathname.endsWith(".json")) {
    event.respondWith(networkFirst(request, DATA_CACHE).catch(() => Response.error()));
    return;
  }

  if (["style", "script", "font", "image"].includes(request.destination)) {
    event.respondWith(staleWhileRevalidate(request, STATIC_CACHE));
  }
});
