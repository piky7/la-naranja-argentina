const DB_NAME = "lna-data-v1";
const STORE_NAME = "responses";
const DB_VERSION = 1;

let databasePromise;

function openDatabase() {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  if (!databasePromise) {
    databasePromise = new Promise(resolve => {
      try {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: "key" });
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => resolve(null);
        request.onblocked = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }
  return databasePromise;
}

export async function getPersistentData(key, { maxAgeMs = Infinity } = {}) {
  const db = await openDatabase();
  if (!db) return null;
  return new Promise(resolve => {
    try {
      const request = db.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).get(String(key));
      request.onsuccess = () => {
        const entry = request.result;
        if (!entry || !("value" in entry)) return resolve(null);
        if (Number.isFinite(maxAgeMs) && Date.now() - entry.savedAt > maxAgeMs) return resolve(null);
        resolve(entry.value);
      };
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function setPersistentData(key, value) {
  const db = await openDatabase();
  if (!db) return false;
  return new Promise(resolve => {
    try {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).put({ key: String(key), value, savedAt: Date.now() });
      transaction.oncomplete = () => resolve(true);
      transaction.onerror = () => resolve(false);
      transaction.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function deletePersistentData(key) {
  const db = await openDatabase();
  if (!db) return false;
  return new Promise(resolve => {
    try {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).delete(String(key));
      transaction.oncomplete = () => resolve(true);
      transaction.onerror = () => resolve(false);
      transaction.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}
