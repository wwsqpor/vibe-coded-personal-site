import { REMEMBER_ME_DAYS, SESSION_HOURS } from '@/auth/config';

/**
 * Keeps the vault key between page loads so a signed-in visitor isn't asked
 * for the password on every reload.
 *
 * The key is a non-extractable CryptoKey stored in IndexedDB: this site can use
 * it to decrypt, but no script (and no one reading browser storage) can read the
 * key itself or turn it back into the password. Nothing about the account is
 * written to localStorage or sessionStorage.
 *
 * - "Remember me": one entry that expires after REMEMBER_ME_DAYS.
 * - Otherwise: an entry tied to this tab through a random id in sessionStorage,
 *   so it is gone when the tab closes (and expires after SESSION_HOURS anyway).
 *
 * Where IndexedDB is unavailable (some private modes, tests), entries are kept
 * in memory for the life of the page.
 */

type Entry = { key: CryptoKey; exp: number };

type Backend = {
  get(id: string): Promise<Entry | undefined>;
  put(id: string, entry: Entry): Promise<void>;
  remove(id: string): Promise<void>;
  entries(): Promise<[string, Entry][]>;
};

const REMEMBERED = 'remembered';
const TAB_ID_KEY = 'auth-tab';
const DAY = 86_400_000;
const HOUR = 3_600_000;

function memoryBackend(): Backend {
  const map = new Map<string, Entry>();
  return {
    get: async (id) => map.get(id),
    put: async (id, entry) => void map.set(id, entry),
    remove: async (id) => void map.delete(id),
    entries: async () => [...map.entries()],
  };
}

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function indexedDbBackend(): Promise<Backend> {
  if (typeof indexedDB === 'undefined') throw new Error('No IndexedDB');
  const open = indexedDB.open('site-auth', 1);
  open.onupgradeneeded = () => open.result.createObjectStore('keys');
  const db = await request(open);
  const store = (mode: IDBTransactionMode) => db.transaction('keys', mode).objectStore('keys');
  return {
    get: (id) => request(store('readonly').get(id) as IDBRequest<Entry | undefined>),
    put: async (id, entry) => void (await request(store('readwrite').put(entry, id))),
    remove: async (id) => void (await request(store('readwrite').delete(id))),
    entries: async () => {
      const s = store('readonly');
      const [keys, values] = await Promise.all([request(s.getAllKeys()), request(s.getAll() as IDBRequest<Entry[]>)]);
      return keys.map((k, i) => [String(k), values[i]] as [string, Entry]);
    },
  };
}

let backend: Promise<Backend> | null = null;
const getBackend = () => (backend ??= indexedDbBackend().catch(() => memoryBackend()));

function tabId(create = false): string | null {
  try {
    let id = sessionStorage.getItem(TAB_ID_KEY);
    if (!id && create) {
      id = crypto.randomUUID();
      sessionStorage.setItem(TAB_ID_KEY, id);
    }
    return id;
  } catch {
    return null; // sessionStorage blocked: the key lives only in memory for this page
  }
}

/** Remembers the key after a successful sign-in, replacing any earlier one. */
export async function saveKey(key: CryptoKey, remember: boolean): Promise<void> {
  await clearKey();
  const db = await getBackend();
  if (remember) {
    await db.put(REMEMBERED, { key, exp: Date.now() + REMEMBER_ME_DAYS * DAY });
  } else {
    const id = tabId(true);
    if (id) await db.put(id, { key, exp: Date.now() + SESSION_HOURS * HOUR });
  }
}

/** The saved key for this tab or a remembered one, if it hasn't expired. Also removes expired entries. */
export async function loadKey(): Promise<CryptoKey | null> {
  const db = await getBackend();
  const now = Date.now();
  for (const [id, entry] of await db.entries()) {
    if (!(entry?.exp > now)) await db.remove(id);
  }
  for (const id of [tabId(), REMEMBERED]) {
    if (!id) continue;
    const entry = await db.get(id);
    if (entry && entry.exp > now) return entry.key;
  }
  return null;
}

/** Forgets the key (sign-out, or a key that no longer opens the vault). */
export async function clearKey(): Promise<void> {
  const db = await getBackend();
  const id = tabId();
  if (id) await db.remove(id);
  await db.remove(REMEMBERED);
  try {
    sessionStorage.removeItem(TAB_ID_KEY);
  } catch {
    /* storage blocked */
  }
}

/** Tests only: start from an empty store. */
export async function resetKeyStoreForTests(): Promise<void> {
  const db = await getBackend();
  for (const [id] of await db.entries()) await db.remove(id);
}
