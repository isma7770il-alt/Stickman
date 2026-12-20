// Small promise wrapper around IndexedDB, where all projects are stored.

const DB_NAME = 'stickman-studio';
const DB_VERSION = 1;

let dbPromise = null;

export function openDB() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    let request;
    try {
      request = indexedDB.open(DB_NAME, DB_VERSION);
    } catch (err) {
      reject(err);
      return;
    }

    request.onupgradeneeded = (event) => upgrade(request.result, event.oldVersion);
    request.onsuccess = () => {
      const db = request.result;
      // Another tab is upgrading the database: release it so the upgrade can finish.
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      // Safari can drop the connection when the app stays in the background for long.
      db.onclose = () => {
        dbPromise = null;
      };
      resolve(db);
    };
    request.onerror = () => reject(request.error);
  }).catch((err) => {
    dbPromise = null;
    throw err;
  });

  return dbPromise;
}

// Each schema change gets its own "if" block, so old databases upgrade step by step.
function upgrade(db, oldVersion) {
  if (oldVersion < 1) {
    db.createObjectStore('projects', { keyPath: 'id' });
  }
}

async function run(storeName, mode, operation, isRetry = false) {
  const db = await openDB();
  let tx;
  try {
    tx = db.transaction(storeName, mode);
  } catch (err) {
    if (err?.name === 'InvalidStateError' && !isRetry) {
      dbPromise = null;
      return run(storeName, mode, operation, true);
    }
    throw err;
  }

  return new Promise((resolve, reject) => {
    const request = operation(tx.objectStore(storeName));
    let result;
    request.onsuccess = () => {
      result = request.result;
    };
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error ?? request.error);
    tx.onabort = () => reject(tx.error ?? new DOMException('Transaction aborted', 'AbortError'));
  });
}

export const dbGet = (store, key) => run(store, 'readonly', (s) => s.get(key));
export const dbGetAll = (store) => run(store, 'readonly', (s) => s.getAll());
export const dbPut = (store, value) => run(store, 'readwrite', (s) => s.put(value));
export const dbDelete = (store, key) => run(store, 'readwrite', (s) => s.delete(key));
