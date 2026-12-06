/**
 * Asset library.
 *
 * Everything the user uploads, pastes or imports is kept here so it can be
 * reused across canvases. Stored in IndexedDB (not localStorage) because images
 * blow past the ~5 MB localStorage limit almost immediately.
 *
 * Privacy: the store is device-local, but every asset is tagged with the
 * account that uploaded it. A new account on the same device must not inherit
 * the previous account's images and files.
 */

export type AssetKind = 'image' | 'file' | 'import';

export interface LibraryAsset {
  id: string;
  name: string;
  kind: AssetKind;
  mime: string;
  size: number;
  dataUrl: string;
  createdAt: string;
  source?: string;
  /** Account that owns this asset. Older records may not have one yet. */
  ownerId?: string;
}

const DB_NAME = 'vector_library';
const STORE = 'assets';
const VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not open the library.'));
  });
}

function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(STORE, mode);
        const request = run(transaction.objectStore(STORE));
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        transaction.oncomplete = () => db.close();
      })
  );
}

/* localStorage fallback for browsers without IndexedDB */
const FALLBACK_KEY = 'vector_library_fallback_v1';

function readFallback(): LibraryAsset[] {
  try {
    const raw = localStorage.getItem(FALLBACK_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeFallback(items: LibraryAsset[]): void {
  try {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(items.slice(0, 40)));
  } catch {
    // Quota exhausted — keep going; the asset simply is not persisted.
  }
}

/**
 * Split the raw store into the current account's assets and the legacy records
 * that can safely be claimed by this account.
 *
 * A legacy record (no ownerId) that predates the account cannot have been
 * uploaded by it, so it is left unclaimed for the older account. This is what
 * stops a newly created account from seeing the previous account's uploads.
 */
export function assetsForAccount(
  all: LibraryAsset[],
  ownerId: string,
  userCreatedAt?: string | null,
): { visible: LibraryAsset[]; claim: LibraryAsset[] } {
  const accountCreated = userCreatedAt ? Date.parse(userCreatedAt) : 0;
  const visible: LibraryAsset[] = [];
  const claim: LibraryAsset[] = [];

  for (const asset of all) {
    if (asset.ownerId) {
      if (asset.ownerId === ownerId) visible.push(asset);
      continue;
    }
    const created = Date.parse(asset.createdAt || '');
    if (accountCreated && Number.isFinite(created) && created < accountCreated) {
      continue;
    }
    const next = { ...asset, ownerId };
    visible.push(next);
    claim.push(next);
  }

  visible.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  return { visible, claim };
}

export async function addAsset(
  input: Omit<LibraryAsset, 'id' | 'createdAt' | 'ownerId'>,
  ownerId?: string | null,
): Promise<LibraryAsset> {
  const asset: LibraryAsset = {
    ...input,
    ownerId: ownerId || 'local',
    id: `asset_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  };

  try {
    await tx('readwrite', (store) => store.put(asset));
  } catch {
    writeFallback([asset, ...readFallback()]);
  }
  return asset;
}

export async function listAssets(
  ownerId?: string | null,
  userCreatedAt?: string | null,
): Promise<LibraryAsset[]> {
  const owner = ownerId || 'local';
  let all: LibraryAsset[] = [];
  let usedFallback = false;

  try {
    all = (await tx<LibraryAsset[]>('readonly', (store) => store.getAll())) || [];
  } catch {
    all = readFallback();
    usedFallback = true;
  }

  const { visible, claim } = assetsForAccount(all, owner, userCreatedAt);

  if (claim.length) {
    if (usedFallback) {
      const byId = new Map(all.map((asset) => [asset.id, asset]));
      claim.forEach((asset) => byId.set(asset.id, asset));
      writeFallback([...byId.values()]);
    } else {
      for (const asset of claim) {
        try {
          await tx('readwrite', (store) => store.put(asset));
        } catch {
          // Adoption is best effort; the asset still renders this session.
        }
      }
    }
  }

  return visible;
}

export async function deleteAsset(id: string, ownerId?: string | null): Promise<void> {
  const owner = ownerId || 'local';
  try {
    const all = (await tx<LibraryAsset[]>('readonly', (store) => store.getAll())) || [];
    const target = all.find((asset) => asset.id === id);
    if (target?.ownerId && target.ownerId !== owner) return;
    await tx('readwrite', (store) => store.delete(id));
  } catch {
    const all = readFallback();
    const target = all.find((asset) => asset.id === id);
    if (target?.ownerId && target.ownerId !== owner) return;
    writeFallback(all.filter((asset) => asset.id !== id));
  }
}

export async function clearLibrary(
  ownerId?: string | null,
  userCreatedAt?: string | null,
): Promise<void> {
  const owner = ownerId || 'local';
  const accountCreated = userCreatedAt ? Date.parse(userCreatedAt) : 0;
  const mine = (asset: LibraryAsset) => {
    if (asset.ownerId) return asset.ownerId === owner;
    const created = Date.parse(asset.createdAt || '');
    return !accountCreated || !Number.isFinite(created) || created >= accountCreated;
  };

  try {
    const all = (await tx<LibraryAsset[]>('readonly', (store) => store.getAll())) || [];
    for (const asset of all) {
      if (mine(asset)) await tx('readwrite', (store) => store.delete(asset.id));
    }
  } catch {
    writeFallback(readFallback().filter((asset) => !mine(asset)));
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function downloadAsset(asset: LibraryAsset): void {
  const link = document.createElement('a');
  link.href = asset.dataUrl;
  link.download = asset.name || 'vector-asset';
  document.body.appendChild(link);
  link.click();
  link.remove();
}
