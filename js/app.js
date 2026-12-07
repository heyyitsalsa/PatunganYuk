/**
 * PatunganYuk bootstrap: icons, language, offline state, service worker, splash.
 */
import { hydrateIcons } from "./components/icons.js";
import { initLanguage, mountLanguageToggle } from "./core/i18n.js";
import { initNavigation } from "./core/navigation.js";
import { showToast } from "./components/toast.js";

const SPLASH_KEY = "pyuk.splashSeen";

function hideSplash() {
  const splash = document.getElementById("splash");
  if (!splash || splash.getAttribute("aria-hidden") === "true") return;
  splash.setAttribute("aria-hidden", "true");
  setTimeout(() => splash.remove(), 320);
  try {
    sessionStorage.setItem(SPLASH_KEY, "1");
  } catch {
    // Ignore private-mode storage restrictions.
  }
}

function setupSplash({ minDuration = 900 } = {}) {
  const splash = document.getElementById("splash");
  if (!splash) return;
  let seen = false;
  try {
    seen = sessionStorage.getItem(SPLASH_KEY) === "1";
  } catch {
    seen = false;
  }
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (seen || reduced) {
    hideSplash();
    return;
  }
  const start = performance.now();
  const finish = () => {
    const elapsed = performance.now() - start;
    setTimeout(hideSplash, Math.max(0, minDuration - elapsed));
  };
  if (document.readyState === "complete") finish();
  else window.addEventListener("load", finish, { once: true });
  // Never let a slow asset trap the user on the splash.
  setTimeout(hideSplash, minDuration + 1500);
}

function setupOfflineState() {
  const update = () => {
    const offline = !navigator.onLine;
    document.body.classList.toggle("is-offline", offline);
    if (offline) {
      showToast("Kamu sedang offline. Perubahan akan disimpan.", {
        type: "warning",
        duration: 6000,
      });
    }
  };
  window.addEventListener("online", () => {
    document.body.classList.remove("is-offline");
    showToast("Kembali online.", { type: "success" });
  });
  window.addEventListener("offline", update);
  if (!navigator.onLine) document.body.classList.add("is-offline");
}

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  if (location.protocol !== "https:" && location.hostname !== "localhost" && location.hostname !== "127.0.0.1") {
    return;
  }
  try {
    const registration = await navigator.serviceWorker.register(
      new URL("../service-worker.js", import.meta.url),
      { type: "classic" },
    );
    if (!registration) return;
    registration.addEventListener("updatefound", () => {
      const worker = registration.installing;
      if (!worker) return;
      worker.addEventListener("statechange", () => {
        if (worker.state === "installed" && navigator.serviceWorker.controller) {
          showToast("Versi baru tersedia. Muat ulang untuk memperbarui.", {
            type: "info",
            duration: 8000,
            action: { label: "Muat ulang", onClick: () => location.reload() },
          });
        }
      });
    });
  } catch (error) {
    console.warn("Service worker gagal didaftarkan:", error);
  }
}

function setupKeyboardInsets() {
  const viewport = globalThis.visualViewport;
  if (!viewport) return;
  const update = () => {
    const active = document.activeElement;
    const typing = active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName);
    const shrunk = viewport.height < window.innerHeight - 120;
    document.body.classList.toggle("keyboard-open", Boolean(typing && shrunk && window.innerWidth <= 768));
  };
  viewport.addEventListener("resize", update);
  document.addEventListener("focusin", update);
  document.addEventListener("focusout", () => setTimeout(update, 50));
}

export function bootstrap({ splash = true } = {}) {
  initNavigation();
  hydrateIcons(document);
  initLanguage({ storage: safeStorage() });
  setupKeyboardInsets();
  document.querySelectorAll("[data-language-toggle]").forEach((button) => {
    mountLanguageToggle(button, { storage: safeStorage() });
  });
  setupOfflineState();
  registerServiceWorker();
  if (splash) setupSplash();

  document.dispatchEvent(new CustomEvent("pyuk:ready"));
  window.PatunganYuk = window.PatunganYuk ?? {};
  window.PatunganYuk.refreshIcons = () => hydrateIcons(document);
}

function safeStorage() {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

bootstrap();
