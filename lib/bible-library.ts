export type BibleVerse = { reference: string; text: string };

const DB_NAME = "fudge-bible-library";
const DB_VERSION = 1;
const STORE_NAME = "libraries";
const KJV_KEY = "kjv-1769";
const EXPECTED_VERSE_COUNT = 31_102;

type StoredVerse = [string, string];

function openBibleDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) request.result.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function readCachedVerses(): Promise<BibleVerse[] | null> {
  return openBibleDb().then((db) => new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).get(KJV_KEY);
    request.onsuccess = () => {
      const stored = request.result as StoredVerse[] | undefined;
      db.close();
      if (!stored || stored.length !== EXPECTED_VERSE_COUNT) return resolve(null);
      resolve(stored.map(([reference, text]) => ({ reference, text })));
    };
    request.onerror = () => { db.close(); reject(request.error); };
  }));
}

function cacheVerses(verses: BibleVerse[]): Promise<void> {
  return openBibleDb().then((db) => new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put(verses.map(({ reference, text }) => [reference, text]), KJV_KEY);
    transaction.oncomplete = () => { db.close(); resolve(); };
    transaction.onerror = () => { db.close(); reject(transaction.error); };
    transaction.onabort = () => { db.close(); reject(transaction.error); };
  }));
}

export async function loadKjvVerseLibrary(): Promise<BibleVerse[]> {
  try {
    const cached = await readCachedVerses();
    if (cached) return cached;
  } catch { /* Fall through to the bundled offline copy. */ }

  const response = await fetch("/data/kjv-verses.json");
  if (!response.ok) throw new Error("The bundled KJV verse library could not be loaded.");
  const tuples = await response.json() as StoredVerse[];
  if (tuples.length !== EXPECTED_VERSE_COUNT) throw new Error("The bundled KJV verse library is incomplete.");
  const verses = tuples.map(([reference, text]) => ({ reference, text }));
  try { await cacheVerses(verses); } catch { /* The bundled copy remains available if IndexedDB is unavailable. */ }
  return verses;
}
