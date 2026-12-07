/** PatunganYuk — small dictionary-based i18n (ID default, EN optional). */

export const PREFS_KEY = "pyuk.prefs.v1";
export const SUPPORTED_LANGUAGES = ["id", "en"];

const dictionaries = {
  id: {
    "common.back": "Kembali",
    "common.close": "Tutup",
    "common.cancel": "Batal",
    "common.save": "Simpan",
    "common.continue": "Lanjutkan",
    "common.search": "Cari",
    "common.loading": "Memuat…",
    "landing.badge": "Patungan tanpa ribet",
    "landing.title1": "Bagi tagihan,",
    "landing.title2": "jaga pertemanan.",
    "landing.subtitle": "Catat pengeluaran, bagi dengan adil, dan selesaikan pembayaran dalam satu tempat.",
    "landing.cta": "Mulai Sekarang",
    "landing.haveAccount": "Sudah punya akun?",
    "landing.signIn": "Masuk",
    "landing.note": "Simulasi lokal · data tersimpan di perangkatmu",
    "landing.langLabel": "Ganti bahasa",
    "auth.welcome": "Selamat datang!",
    "auth.signInSubtitle": "Masuk untuk melanjutkan patunganmu.",
    "auth.email": "Email",
    "auth.password": "Kata sandi",
    "auth.remember": "Ingat saya",
    "auth.forgot": "Lupa kata sandi?",
    "auth.signIn": "Masuk",
    "auth.or": "atau lanjut dengan",
    "auth.google": "Google",
    "auth.noAccount": "Belum punya akun?",
    "auth.signUp": "Daftar",
    "auth.name": "Nama lengkap",
    "auth.phone": "Nomor telepon (opsional)",
    "auth.confirmPassword": "Konfirmasi kata sandi",
    "auth.signUpTitle": "Buat akun",
    "auth.signUpSubtitle": "Mulai patungan pertama dalam satu menit.",
    "auth.haveAccount": "Sudah punya akun?",
    "auth.forgotTitle": "Lupa kata sandi?",
    "auth.forgotSubtitle": "Masukkan emailmu. Kami akan mengirim tautan reset (simulasi).",
    "auth.recoverTitle": "Tenang, bisa diatur.",
    "auth.recoverText": "Kami akan mengirim tautan untuk membuat kata sandi baru ke emailmu.",
    "auth.registeredEmail": "Alamat email terdaftar",
    "auth.sendReset": "Kirim Tautan Pemulihan",
    "auth.checkEmailTopbar": "Cek emailmu",
    "auth.checkEmailSentTitle": "Tautan sudah terkirim!",
    "auth.checkEmailHelp": "Kami mengirim instruksi pemulihan ke emailmu. Cek kotak masuk atau folder spam, ya.",
    "auth.checkEmailSuccess": "Email pemulihan berhasil dikirim",
    "auth.checkEmailValid": "Tautan berlaku selama 60 menit.",
    "auth.openReset": "Buka tautan reset",
    "auth.backToSignIn": "Kembali ke halaman masuk",
    "auth.checkEmailNote": "Tautan reset hanya dapat dipakai sekali.",
    "auth.forgotNote": "Pastikan kamu masih bisa mengakses alamat email yang digunakan saat mendaftar.",
    "auth.checkEmailTitle": "Cek email kamu",
    "auth.checkEmailSubtitle": "Tautan reset sudah disiapkan. Di aplikasi demo, tautan ditampilkan langsung.",
    "auth.demoAccounts": "Akun demo",
    "auth.demoHint": "Pilih akun untuk mencoba peran yang berbeda.",
    "auth.invalidCredentials": "Email atau kata sandi salah.",
    "auth.passwordHint": "Minimal 6 karakter.",
    "auth.terms": "Dengan mendaftar, kamu menyetujui Ketentuan Layanan dan Kebijakan Privasi PatunganYuk.",
    "styleguide.title": "Design System",
    "styleguide.subtitle": "Token dan komponen PatunganYuk dari Figma.",
    "styleguide.colors": "Warna",
    "styleguide.type": "Tipografi",
    "styleguide.buttons": "Tombol",
    "styleguide.forms": "Form",
    "styleguide.cards": "Kartu",
    "styleguide.badges": "Status",
    "styleguide.states": "State",
    "styleguide.overlays": "Modal, Sheet, Toast",
    "styleguide.split": "Split Bill",
  },
};

export function normalizeLanguage(value) {
  return SUPPORTED_LANGUAGES.includes(value) ? value : "id";
}

export function getStoredLanguage(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(PREFS_KEY);
    if (!raw) return "id";
    const parsed = JSON.parse(raw);
    return normalizeLanguage(parsed.language);
  } catch {
    return "id";
  }
}

export function storeLanguage(language, storage = globalThis.localStorage) {
  const value = normalizeLanguage(language);
  try {
    const raw = storage?.getItem(PREFS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    storage?.setItem(PREFS_KEY, JSON.stringify({ ...parsed, language: value }));
  } catch {
    // Preference persistence is best effort.
  }
  return value;
}

export function t(key, language = "id") {
  const lang = normalizeLanguage(language);
  return dictionaries[lang]?.[key] ?? dictionaries.id[key] ?? key;
}

export function applyTranslations(root = document, language = "id") {
  const lang = normalizeLanguage(language);
  root.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n, lang);
  });
  root.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    el.setAttribute("placeholder", t(el.dataset.i18nPlaceholder, lang));
  });
  root.querySelectorAll("[data-i18n-aria-label]").forEach((el) => {
    el.setAttribute("aria-label", t(el.dataset.i18nAriaLabel, lang));
  });
  root.querySelectorAll("[data-i18n-title]").forEach((el) => {
    el.setAttribute("title", t(el.dataset.i18nTitle, lang));
  });
  return lang;
}

export function setLanguage(language, { storage = globalThis.localStorage, root = document } = {}) {
  const value = storeLanguage(language, storage);
  root.documentElement?.setAttribute("lang", value);
  applyTranslations(root, value);
  root.dispatchEvent?.(new CustomEvent("pyuk:language", { detail: { language: value } }));
  return value;
}

export function initLanguage({ storage = globalThis.localStorage, root = document } = {}) {
  const language = getStoredLanguage(storage);
  root.documentElement?.setAttribute("lang", language);
  applyTranslations(root, language);
  return language;
}

export function mountLanguageToggle(button, { storage = globalThis.localStorage } = {}) {
  if (!button) return;
  let language = getStoredLanguage(storage);
  const render = () => {
    button.textContent = language === "id" ? "ID" : "EN";
    button.setAttribute("aria-label", t("landing.langLabel", language));
    button.dataset.language = language;
  };
  render();
  button.addEventListener("click", () => {
    language = setLanguage(language === "id" ? "en" : "id", { storage });
    render();
  });
}
