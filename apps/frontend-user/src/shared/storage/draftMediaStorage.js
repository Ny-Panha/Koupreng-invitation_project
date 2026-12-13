const DB_NAME = "koupreng_draft_media";
const DB_VERSION = 1;
const STORE_NAME = "files";

function openDatabase() {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("Draft media storage is unavailable in this browser."));
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: "key" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function recordKey(draftId, kind) {
  return `${draftId}:${kind}`;
}

function putDraftMedia(database, record) {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    const request = transaction.objectStore(STORE_NAME).put(record);
    let settled = false;
    const fail = (err) => {
      if (settled) return;
      settled = true;
      reject(err || new Error("IndexedDB write failed"));
    };
    request.onerror = (event) => {
      event.preventDefault?.();
      fail(request.error || transaction.error);
    };
    transaction.oncomplete = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    transaction.onabort = () => fail(request.error || transaction.error);
    transaction.onerror = () => fail(request.error || transaction.error);
  });
}

export async function saveDraftMediaFile(draftId, kind, file) {
  if (!draftId || !kind || !(file instanceof Blob)) {
    throw new Error("A valid draft, media kind, and file are required.");
  }
  const record = {
    key: recordKey(draftId, kind),
    draftId,
    kind,
    name: file.name || `${kind}-media`,
    type: file.type || "application/octet-stream",
    size: file.size,
    updatedAt: Date.now(),
  };
  const database = await openDatabase();
  try {
    await putDraftMedia(database, { ...record, file });
  } catch (error) {
    // WebKit builds may reject Blob-backed File entries in IndexedDB (sometimes with null transaction.error);
    // fall back to persisting raw bytes and reconstruct File on read.
    if (error && !["UnknownError", "DataCloneError"].includes(error?.name) && !/IndexedDB write/i.test(error?.message || "")) {
      throw error;
    }
    await putDraftMedia(database, { ...record, bytes: await file.arrayBuffer(), lastModified: file.lastModified });
  } finally {
    database.close();
  }
}

export async function loadDraftMediaFile(draftId, kind) {
  if (!draftId || !kind) return null;
  const database = await openDatabase();
  try {
    const record = await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).get(recordKey(draftId, kind));
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
    if (!(record?.bytes instanceof ArrayBuffer)) return record;
    const { bytes, lastModified, ...metadata } = record;
    return { ...metadata, file: new File([bytes], metadata.name, { type: metadata.type, lastModified }) };
  } finally {
    database.close();
  }
}

export async function loadDraftMediaFiles(draftId) {
  const entries = await Promise.all(
    ["cover", "openingVideo", "music"].map(async (kind) => [kind, await loadDraftMediaFile(draftId, kind)])
  );
  return Object.fromEntries(entries.filter(([, value]) => Boolean(value)));
}

export async function deleteDraftMediaFile(draftId, kind) {
  if (!draftId || !kind) return;
  const database = await openDatabase();
  try {
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
      transaction.onerror = () => reject(transaction.error);
      transaction.objectStore(STORE_NAME).delete(recordKey(draftId, kind));
    });
  } finally {
    database.close();
  }
}
