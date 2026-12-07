import "../../js/app.js";
import { Database } from "../core/db.js";
import { loadSeed } from "../core/seed.js";
import {
  AuthError,
  getCurrentUser,
  requestPasswordReset,
  resetPassword,
  signIn,
  signUp,
} from "../services/auth-service.js";
import { showToast } from "../components/toast.js";
import { iconSvg } from "../components/icons.js";
import { getStoredLanguage, t } from "../core/i18n.js";

const page = document.body.dataset.authPage;
const form = document.getElementById("auth-form");
const errorBox = form?.querySelector("[data-form-error]");
const submitButton = form?.querySelector("[data-submit]");
const submitLabel = form?.querySelector("[data-submit-label]");
const HOME_URL = "../home/index.html";

const db = new Database({ storage: safeStorage(), seedProvider: loadSeed });

function safeStorage() {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

function safeReturnTo() {
  const value = new URLSearchParams(location.search).get("returnTo");
  if (!value) return HOME_URL;
  try {
    const url = new URL(value, location.href);
    if (url.origin !== location.origin) return HOME_URL;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return HOME_URL;
  }
}

function showError(message) {
  if (!errorBox) return;
  errorBox.innerHTML = `${iconSvg("alert-circle", { size: 18 })}<span></span>`;
  errorBox.querySelector("span").textContent = message;
  errorBox.classList.add("is-visible");
}

function clearError() {
  if (!errorBox) return;
  errorBox.textContent = "";
  errorBox.classList.remove("is-visible");
}

function setLoading(loading, label) {
  if (!submitButton) return;
  submitButton.disabled = loading;
  if (submitLabel) submitLabel.textContent = loading ? "Memproses…" : label;
  submitButton.classList.toggle("is-loading", loading);
}

function setFieldInvalid(selector, invalid) {
  const field = document.querySelector(selector);
  if (field) field.setAttribute("aria-invalid", String(invalid));
}

function requireValue(value, message) {
  if (!String(value ?? "").trim()) throw new AuthError(message, "REQUIRED");
}

function mountPasswordToggles() {
  document.querySelectorAll("[data-password-toggle]").forEach((button) => {
    button.addEventListener("click", () => {
      const input = document.querySelector(button.dataset.passwordToggle);
      if (!input) return;
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      button.setAttribute("aria-label", show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi");
      button.innerHTML = iconSvg(show ? "eye-off" : "eye", { size: 18 });
    });
  });
}

function mountGoogle() {
  document.querySelector("[data-google]")?.addEventListener("click", () => {
    showToast("Masuk dengan Google belum tersedia.", { type: "info" });
  });
}

function redirectIfAuthenticated() {
  if (["check-email", "reset-password"].includes(page)) return;
  const current = getCurrentUser(db, { storage: safeStorage() });
  if (current) location.replace(safeReturnTo());
}

async function handleSignIn(event) {
  event.preventDefault();
  clearError();
  const email = form.email.value;
  const password = form.password.value;
  try {
    requireValue(email, "Email wajib diisi.");
    requireValue(password, "Kata sandi wajib diisi.");
    setLoading(true, "Masuk");
    signIn(db, { email, password }, { storage: safeStorage() });
    showToast("Berhasil masuk. Selamat datang!", { type: "success", duration: 1800 });
    setTimeout(() => location.href = safeReturnTo(), 220);
  } catch (error) {
    showError(error.message ?? "Gagal masuk.");
    setFieldInvalid("#email", true);
    setFieldInvalid("#password", true);
  } finally {
    setLoading(false, "Masuk");
  }
}

async function handleSignUp(event) {
  event.preventDefault();
  clearError();
  const name = form.name.value;
  const email = form.email.value;
  const phone = form.phone.value;
  const password = form.password.value;
  const confirmPassword = form.confirmPassword.value;
  try {
    requireValue(name, "Nama wajib diisi.");
    requireValue(email, "Email wajib diisi.");
    requireValue(password, "Kata sandi wajib diisi.");
    if (password !== confirmPassword) {
      throw new AuthError("Konfirmasi kata sandi tidak cocok.", "PASSWORD_MISMATCH");
    }
    setLoading(true, "Daftar");
    signUp(db, { name, email, phone, password }, { storage: safeStorage() });
    showToast("Akun berhasil dibuat.", { type: "success", duration: 1800 });
    setTimeout(() => location.href = safeReturnTo(), 220);
  } catch (error) {
    showError(error.message ?? "Gagal mendaftar.");
  } finally {
    setLoading(false, "Daftar");
  }
}

async function handleForgot(event) {
  event.preventDefault();
  clearError();
  const email = form.email.value;
  try {
    requireValue(email, "Email wajib diisi.");
    setLoading(true, t("auth.sendReset", getStoredLanguage()));
    const result = requestPasswordReset(db, email);
    try {
      sessionStorage.setItem("pyuk.resetEmail", email.trim().toLowerCase());
      if (result.demoToken) sessionStorage.setItem("pyuk.resetToken", result.demoToken);
      else sessionStorage.removeItem("pyuk.resetToken");
    } catch {
      // Session storage is optional.
    }
    location.href = "check-email.html";
  } catch (error) {
    showError(error.message ?? "Gagal mengirim tautan reset.");
  } finally {
    setLoading(false, t("auth.sendReset", getStoredLanguage()));
  }
}

async function handleResetPassword(event) {
  event.preventDefault();
  clearError();
  const password = form.password.value;
  const confirmPassword = form.confirmPassword.value;
  const token = new URLSearchParams(location.search).get("token") ?? sessionStorage.getItem("pyuk.resetToken");
  try {
    if (!token) throw new AuthError("Tautan reset tidak valid. Minta tautan baru.", "INVALID_TOKEN");
    requireValue(password, "Kata sandi baru wajib diisi.");
    if (password !== confirmPassword) {
      throw new AuthError("Konfirmasi kata sandi tidak cocok.", "PASSWORD_MISMATCH");
    }
    setLoading(true, "Simpan kata sandi");
    resetPassword(db, { token, password });
    try {
      sessionStorage.removeItem("pyuk.resetToken");
      sessionStorage.removeItem("pyuk.resetEmail");
    } catch {
      // optional
    }
    showToast("Kata sandi berhasil diubah. Silakan masuk.", { type: "success", duration: 3200 });
    setTimeout(() => location.href = "sign-in.html", 700);
  } catch (error) {
    showError(error.message ?? "Gagal mengubah kata sandi.");
  } finally {
    setLoading(false, "Simpan kata sandi");
  }
}

function renderCheckEmail() {
  const email = sessionStorage.getItem("pyuk.resetEmail");
  const token = sessionStorage.getItem("pyuk.resetToken");
  const address = document.getElementById("check-email-address");
  const link = document.getElementById("open-reset-link");
  const note = document.getElementById("check-email-note");
  if (address) {
    const lang = getStoredLanguage();
    address.textContent = email
      ? (lang === "en"
        ? `We sent recovery instructions to ${email}. Check your inbox or spam folder.`
        : `Kami mengirim instruksi pemulihan ke ${email}. Cek kotak masuk atau folder spam, ya.`)
      : t("auth.checkEmailHelp", lang);
  }
  if (link) {
    if (token) {
      link.href = `reset-password.html?token=${encodeURIComponent(token)}`;
    } else {
      link.hidden = true;
      if (note) {
        note.textContent = getStoredLanguage() === "en"
          ? "If the email exists in the demo data, the reset link appears here. Try a demo account email."
          : "Jika email terdaftar di data demo, tautan reset akan muncul di sini. Coba email akun demo.";
      }
    }
  }
}

async function boot() {
  mountPasswordToggles();
  mountGoogle();
  try {
    await db.init();
  } catch (error) {
    showError(error.message ?? "Data lokal tidak dapat dimuat. Coba reset data demo.");
    return;
  }

  if (page === "sign-in") {
    redirectIfAuthenticated();
    form?.addEventListener("submit", handleSignIn);
  } else if (page === "sign-up") {
    redirectIfAuthenticated();
    form?.addEventListener("submit", handleSignUp);
  } else if (page === "forgot-password") {
    redirectIfAuthenticated();
    form?.addEventListener("submit", handleForgot);
  } else if (page === "check-email") {
    renderCheckEmail();
  } else if (page === "reset-password") {
    form?.addEventListener("submit", handleResetPassword);
    const token = new URLSearchParams(location.search).get("token");
    if (!token && !sessionStorage.getItem("pyuk.resetToken")) {
      showError("Tautan reset tidak ditemukan. Minta tautan baru dari halaman lupa kata sandi.");
      submitButton?.setAttribute("disabled", "disabled");
    }
  }
}

boot();
