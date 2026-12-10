// The chosen room photo is kept in this browser's IndexedDB while the Studio
// draft is open, so it survives a reload or the trip to the sign-in email.
// It is removed when the project is saved, the photo is removed, or the
// visitor starts over. Nothing here leaves the device.

const DB_NAME = 'visionary';
const STORE = 'studio-photo';
const KEY = 'draft';

type StoredPhoto = { blob: Blob; name: string; type: string; lastModified: number; key: string };

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'));
  });
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await open();
  try {
    return await new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = action(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request ? request.result : undefined);
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
    });
  } finally {
    db.close();
  }
}

export async function savePhotoDraft(file: File, key: string): Promise<void> {
  const value: StoredPhoto = { blob: file, name: file.name, type: file.type, lastModified: file.lastModified, key };
  try {
    await run('readwrite', (store) => store.put(value, KEY));
  } catch {
    // Private mode or storage blocked: the photo just is not remembered.
  }
}

export async function loadPhotoDraft(): Promise<{ file: File; key: string } | null> {
  try {
    const value = (await run<StoredPhoto | undefined>('readonly', (store) => store.get(KEY))) as StoredPhoto | undefined;
    if (!value?.blob || typeof value.key !== 'string') return null;
    return { file: new File([value.blob], value.name, { type: value.type, lastModified: value.lastModified }), key: value.key };
  } catch {
    return null;
  }
}

export async function clearPhotoDraft(): Promise<void> {
  try {
    await run('readwrite', (store) => store.delete(KEY));
  } catch {
    // nothing to clear
  }
}
