/**
 * PatunganYuk — IndexedDB media store (receipts, payment proofs, avatars).
 * LocalStorage only stores media IDs.
 */

const DB_NAME = "pyuk-media";
const DB_VERSION = 1;
const STORE = "files";
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

export class MediaError extends Error {
  constructor(message, code = "MEDIA_ERROR") {
    super(message);
    this.name = "MediaError";
    this.code = code;
  }
}

function requireIndexedDb() {
  if (!globalThis.indexedDB) {
    throw new MediaError("Browser tidak mendukung penyimpanan gambar", "NO_INDEXEDDB");
  }
}

export function openMediaDb() {
  requireIndexedDb();
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: "id" });
        store.createIndex("ownerUserId", "ownerUserId");
        store.createIndex("kind", "kind");
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new MediaError("Gagal membuka penyimpanan gambar", "OPEN_FAILED"));
  });
}

export function validateImageFile(file) {
  if (!file) throw new MediaError("Pilih file gambar", "NO_FILE");
  if (!ALLOWED.has(file.type)) {
    throw new MediaError("Format harus JPG, PNG, atau WebP", "INVALID_TYPE");
  }
  if (file.size > MAX_BYTES) {
    throw new MediaError("Ukuran gambar maksimal 5 MB", "TOO_LARGE");
  }
  return true;
}

export function compressImage(file, { maxSize = 1600, quality = 0.82 } = {}) {
  validateImageFile(file);
  if (!globalThis.createImageBitmap || !globalThis.document) return Promise.resolve(file);

  return createImageBitmap(file)
    .then((bitmap) => {
      const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      context.drawImage(bitmap, 0, 0, width, height);
      bitmap.close?.();
      return new Promise((resolve, reject) => {
        canvas.toBlob(
          (blob) => {
            if (!blob) reject(new MediaError("Gagal mengompres gambar", "COMPRESS_FAILED"));
            else resolve(new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg" }));
          },
          "image/jpeg",
          quality,
        );
      });
    })
    .catch(() => file);
}

export async function putMedia(record) {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(record);
    tx.oncomplete = () => {
      db.close();
      resolve(record);
    };
    tx.onerror = () => {
      db.close();
      reject(new MediaError("Gagal menyimpan gambar", "WRITE_FAILED"));
    };
  });
}

export async function getMedia(id) {
  if (!id) return null;
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const request = tx.objectStore(STORE).get(id);
    request.onsuccess = () => {
      db.close();
      resolve(request.result ?? null);
    };
    request.onerror = () => {
      db.close();
      reject(new MediaError("Gagal membaca gambar", "READ_FAILED"));
    };
  });
}

export async function deleteMedia(id) {
  if (!id) return false;
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve(true);
    };
    tx.onerror = () => {
      db.close();
      reject(new MediaError("Gagal menghapus gambar", "DELETE_FAILED"));
    };
  });
}

export async function clearMedia() {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).clear();
    tx.oncomplete = () => {
      db.close();
      resolve(true);
    };
    tx.onerror = () => {
      db.close();
      reject(new MediaError("Gagal membersihkan gambar", "CLEAR_FAILED"));
    };
  });
}

export async function listMedia() {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const request = tx.objectStore(STORE).getAll();
    request.onsuccess = () => {
      db.close();
      resolve(request.result ?? []);
    };
    request.onerror = () => {
      db.close();
      reject(new MediaError("Gagal membaca daftar gambar", "LIST_FAILED"));
    };
  });
}

const objectUrls = new Map();

export async function getMediaUrl(id) {
  if (!id) return null;
  if (objectUrls.has(id)) return objectUrls.get(id);
  const record = await getMedia(id);
  if (!record?.blob) return null;
  const url = URL.createObjectURL(record.blob);
  objectUrls.set(id, url);
  return url;
}

export function revokeMediaUrl(id) {
  const url = objectUrls.get(id);
  if (url) {
    URL.revokeObjectURL(url);
    objectUrls.delete(id);
  }
}

export function revokeAllMediaUrls() {
  for (const url of objectUrls.values()) URL.revokeObjectURL(url);
  objectUrls.clear();
}
