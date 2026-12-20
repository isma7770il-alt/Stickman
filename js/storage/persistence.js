// Ask the browser to keep the studio's data, and report storage usage.

export async function requestPersistence() {
  try {
    if (!navigator.storage?.persist) return false;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export async function getStorageStatus() {
  const status = { persisted: false, usage: null, quota: null };
  try {
    if (navigator.storage?.persisted) status.persisted = await navigator.storage.persisted();
    if (navigator.storage?.estimate) {
      const { usage, quota } = await navigator.storage.estimate();
      status.usage = usage ?? null;
      status.quota = quota ?? null;
    }
  } catch {
    // Not supported: the caller simply shows less information.
  }
  return status;
}

// True when the studio was opened from the iPad Home Screen.
export function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}
