/*
 * Media you've picked in the editor but haven't published yet. Videos are too big for
 * localStorage, so they wait in IndexedDB (in this browser only) until you publish or
 * discard the draft.
 */

export interface PendingMedia {
  /** Where it will be committed, relative to public/ (e.g. "media/demo-k3x9.mp4"). */
  path: string;
  name: string;
  size: number;
  type: string;
  blob: Blob;
}

const DB = "portfolio-editor";
const STORE = "media";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: "path" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export const putMedia = (m: PendingMedia) => run("readwrite", (s) => s.put(m)).then(() => undefined);
export const getAllMedia = () => run<PendingMedia[]>("readonly", (s) => s.getAll() as IDBRequest<PendingMedia[]>);
export const deleteMedia = (path: string) => run("readwrite", (s) => s.delete(path)).then(() => undefined);
export const clearMedia = () => run("readwrite", (s) => s.clear()).then(() => undefined);
