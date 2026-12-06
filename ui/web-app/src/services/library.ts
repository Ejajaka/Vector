/**
 * Asset library.
 *
 * Everything the user uploads, pastes or imports is kept here so it can be
 * reused across canvases. IndexedDB is the offline cache; when the user is
 * signed in, the same records are uploaded to Supabase Storage and described in
 * `project_memory` so the library follows the account across web and desktop.
 *
 * Privacy: assets are scoped to the account that uploaded them. A new account
 * on the same device must not inherit the previous account's images and files.
 */

import { LIBRARY_PROJECT_MARKER } from './projectMarkers.ts';
import { loadProjectMemory, saveProjectMemory } from './projectMemory.ts';
import { supabase } from './supabase/client.ts';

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
  /** True until a signed-in upload reaches the cloud. */
  pendingUpload?: boolean;
}

interface CloudAsset {
  id: string;
  name: string;
  kind: AssetKind;
  mime: string;
  size: number;
  createdAt: string;
  source?: string;
  storagePath: string;
}

const DB_NAME = 'vector_library';
const STORE = 'assets';
const VERSION = 1;

const BUCKET = 'requirement-documents';
const CLOUD_MANIFEST_KEY = 'library_assets_v1';
const MIGRATION_PREFIX = 'vector_library_cloud_migrated_v1_';
const SIGNED_URL_SECONDS = 60 * 60 * 24 * 7;

const LIBRARY_NAMESPACE = '6ba7b811-9dad-11d1-80b4-00c04fd430c8';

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

async function readLocal(): Promise<LibraryAsset[]> {
  try {
    return (await tx<LibraryAsset[]>('readonly', (store) => store.getAll())) || [];
  } catch {
    return readFallback();
  }
}

async function putLocal(asset: LibraryAsset): Promise<void> {
  try {
    await tx('readwrite', (store) => store.put(asset));
  } catch {
    const all = readFallback();
    writeFallback([asset, ...all.filter((item) => item.id !== asset.id)]);
  }
}

function bytesToUuid(bytes: Uint8Array): string {
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

function uuidToBytes(uuid: string): Uint8Array {
  const hex = uuid.replace(/-/g, '');
  const bytes = new Uint8Array(16);
  for (let index = 0; index < 16; index += 1) {
    bytes[index] = parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  }
  return bytes;
}

function fallbackUuid(input: string): string {
  let a = 0x811c9dc5;
  let b = 0x01000193;
  let c = 0x9e3779b9;
  let d = 0x85ebca6b;
  for (let index = 0; index < input.length; index += 1) {
    const code = input.charCodeAt(index);
    a = Math.imul(a ^ code, 16777619);
    b = Math.imul(b ^ code, 2246822519);
    c = Math.imul(c ^ code, 3266489917);
    d = Math.imul(d ^ code, 668265263);
  }
  const hex = [a, b, c, d].map((value) => (value >>> 0).toString(16).padStart(8, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

/** A stable hidden project anchors the account's cloud library. */
async function libraryProjectId(ownerId: string): Promise<string> {
  const name = `vector-library:${ownerId}`;
  const subtle = typeof crypto !== 'undefined' ? crypto.subtle : undefined;
  if (subtle) {
    try {
      const namespace = uuidToBytes(LIBRARY_NAMESPACE);
      const encoded = new TextEncoder().encode(name);
      const data = new Uint8Array(namespace.length + encoded.length);
      data.set(namespace);
      data.set(encoded, namespace.length);
      const digest = new Uint8Array(await subtle.digest('SHA-1', data));
      digest[6] = (digest[6] & 0x0f) | 0x50;
      digest[8] = (digest[8] & 0x3f) | 0x80;
      return bytesToUuid(digest.slice(0, 16));
    } catch {
      // Fall through to the deterministic hash.
    }
  }
  return fallbackUuid(name);
}

async function ensureLibraryProject(ownerId: string): Promise<string | null> {
  if (!supabase || !ownerId || ownerId === 'local') return null;
  const id = await libraryProjectId(ownerId);
  try {
    const { data } = await supabase.from('projects').select('id, owner_id').eq('id', id).maybeSingle();
    if (data?.owner_id === ownerId) return id;
    if (data && data.owner_id !== ownerId) return null;

    const { error } = await supabase.from('projects').insert({
      id,
      owner_id: ownerId,
      name: 'Vector Library',
      description: LIBRARY_PROJECT_MARKER,
    });
    if (!error) return id;

    // A second device may have created it between the read and the insert.
    const { data: retry } = await supabase.from('projects').select('id, owner_id').eq('id', id).maybeSingle();
    return retry?.owner_id === ownerId ? id : null;
  } catch {
    return null;
  }
}

async function readManifest(projectId: string): Promise<CloudAsset[]> {
  try {
    const value = await loadProjectMemory<CloudAsset[]>(projectId, CLOUD_MANIFEST_KEY, []);
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

async function writeManifest(projectId: string, assets: CloudAsset[]): Promise<void> {
  try {
    await saveProjectMemory(projectId, CLOUD_MANIFEST_KEY, assets);
  } catch {
    // Offline: the local asset stays pending and retries on the next list.
  }
}

function dataUrlToBlob(dataUrl: string): Blob {
  const comma = dataUrl.indexOf(',');
  const meta = comma >= 0 ? dataUrl.slice(0, comma) : '';
  const body = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
  const mime = /data:([^;]+)/i.exec(meta)?.[1] || 'application/octet-stream';
  if (/;base64/i.test(meta)) {
    const binary = atob(body);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return new Blob([bytes], { type: mime });
  }
  return new Blob([decodeURIComponent(body)], { type: mime });
}

function safeFileName(name: string): string {
  const cleaned = (name || 'asset')
    .replace(/[^\w.\- ]+/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(-100);
  return cleaned || 'asset';
}

async function uploadAssetToCloud(projectId: string, asset: LibraryAsset): Promise<CloudAsset | null> {
  if (!supabase || !asset.dataUrl.startsWith('data:')) return null;
  const storagePath = `${projectId}/library/${asset.id}/${safeFileName(asset.name)}`;
  try {
    const blob = dataUrlToBlob(asset.dataUrl);
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(storagePath, blob, { upsert: true, contentType: asset.mime || undefined });
    if (error) return null;
    return {
      id: asset.id,
      name: asset.name,
      kind: asset.kind,
      mime: asset.mime,
      size: asset.size,
      createdAt: asset.createdAt,
      source: asset.source,
      storagePath,
    };
  } catch {
    return null;
  }
}

function sortNewestFirst(assets: LibraryAsset[]): LibraryAsset[] {
  return assets.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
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

  return { visible: sortNewestFirst(visible), claim };
}

export async function addAsset(
  input: Omit<LibraryAsset, 'id' | 'createdAt' | 'ownerId' | 'pendingUpload'>,
  ownerId?: string | null,
): Promise<LibraryAsset> {
  const asset: LibraryAsset = {
    ...input,
    ownerId: ownerId || 'local',
    pendingUpload: true,
    id: `asset_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  };

  await putLocal(asset);

  if (supabase && asset.ownerId && asset.ownerId !== 'local') {
    const projectId = await ensureLibraryProject(asset.ownerId);
    if (projectId) {
      const uploaded = await uploadAssetToCloud(projectId, asset);
      if (uploaded) {
        const manifest = await readManifest(projectId);
        if (!manifest.some((item) => item.id === uploaded.id)) {
          await writeManifest(projectId, [uploaded, ...manifest]);
        }
        asset.pendingUpload = false;
        await putLocal(asset);
      }
    }
  }

  return asset;
}

export async function listAssets(
  ownerId?: string | null,
  userCreatedAt?: string | null,
): Promise<LibraryAsset[]> {
  const owner = ownerId || 'local';
  const all = await readLocal();
  const { visible, claim } = assetsForAccount(all, owner, userCreatedAt);

  for (const asset of claim) {
    await putLocal(asset);
  }

  if (!supabase || owner === 'local') return visible;

  const projectId = await ensureLibraryProject(owner);
  if (!projectId) return visible;

  let manifest = await readManifest(projectId);
  const byId = new Map(manifest.map((asset) => [asset.id, asset]));
  let changed = false;

  const migrationKey = `${MIGRATION_PREFIX}${owner}`;
  let migrated = false;
  try {
    migrated = localStorage.getItem(migrationKey) === 'done';
  } catch {
    migrated = false;
  }

  const toUpload = visible.filter(
    (asset) =>
      !byId.has(asset.id) &&
      (asset.pendingUpload || (!migrated && asset.dataUrl.startsWith('data:'))),
  );

  for (const asset of toUpload) {
    const uploaded = await uploadAssetToCloud(projectId, asset);
    if (uploaded) {
      byId.set(uploaded.id, uploaded);
      changed = true;
      await putLocal({ ...asset, pendingUpload: false });
    }
  }

  if (changed) {
    manifest = [...byId.values()];
    await writeManifest(projectId, manifest);
  }

  if (!migrated) {
    try {
      localStorage.setItem(migrationKey, 'done');
    } catch {
      // ignore
    }
  }

  const cloudAssets: LibraryAsset[] = [];
  for (const entry of manifest) {
    try {
      const { data, error } = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(entry.storagePath, SIGNED_URL_SECONDS);
      if (error || !data?.signedUrl) continue;
      cloudAssets.push({
        id: entry.id,
        name: entry.name,
        kind: entry.kind,
        mime: entry.mime,
        size: entry.size,
        createdAt: entry.createdAt,
        source: entry.source,
        ownerId: owner,
        dataUrl: data.signedUrl,
        pendingUpload: false,
      });
    } catch {
      // A single missing object should not blank the whole library.
    }
  }

  for (const asset of cloudAssets) {
    await putLocal(asset);
  }

  const pending = visible.filter(
    (asset) => asset.pendingUpload && !manifest.some((entry) => entry.id === asset.id),
  );
  const merged = new Map<string, LibraryAsset>();
  for (const asset of cloudAssets) merged.set(asset.id, asset);
  for (const asset of pending) merged.set(asset.id, asset);

  return sortNewestFirst([...merged.values()]);
}

export async function deleteAsset(id: string, ownerId?: string | null): Promise<void> {
  const owner = ownerId || 'local';
  try {
    const all = await readLocal();
    const target = all.find((asset) => asset.id === id);
    if (target?.ownerId && target.ownerId !== owner) return;
    await tx('readwrite', (store) => store.delete(id));
  } catch {
    const all = readFallback();
    const target = all.find((asset) => asset.id === id);
    if (target?.ownerId && target.ownerId !== owner) return;
    writeFallback(all.filter((asset) => asset.id !== id));
  }

  if (!supabase || owner === 'local') return;
  const projectId = await ensureLibraryProject(owner);
  if (!projectId) return;
  const manifest = await readManifest(projectId);
  const entry = manifest.find((asset) => asset.id === id);
  if (!entry) return;
  try {
    await supabase.storage.from(BUCKET).remove([entry.storagePath]);
  } catch {
    // The manifest entry is still removed so it stops reappearing.
  }
  await writeManifest(projectId, manifest.filter((asset) => asset.id !== id));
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
    const all = await readLocal();
    for (const asset of all) {
      if (mine(asset)) await tx('readwrite', (store) => store.delete(asset.id));
    }
  } catch {
    writeFallback(readFallback().filter((asset) => !mine(asset)));
  }

  if (!supabase || owner === 'local') return;
  const projectId = await ensureLibraryProject(owner);
  if (!projectId) return;
  const manifest = await readManifest(projectId);
  if (manifest.length) {
    try {
      await supabase.storage.from(BUCKET).remove(manifest.map((asset) => asset.storagePath));
    } catch {
      // Clear the manifest anyway; orphaned objects are harmless.
    }
  }
  await writeManifest(projectId, []);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function downloadAsset(asset: LibraryAsset): void {
  const trigger = (href: string, revoke = false) => {
    const link = document.createElement('a');
    link.href = href;
    link.download = asset.name || 'vector-asset';
    document.body.appendChild(link);
    link.click();
    link.remove();
    if (revoke) URL.revokeObjectURL(href);
  };

  if (!/^https?:/i.test(asset.dataUrl)) {
    trigger(asset.dataUrl);
    return;
  }

  void fetch(asset.dataUrl)
    .then((response) => response.blob())
    .then((blob) => trigger(URL.createObjectURL(blob), true))
    .catch(() => window.open(asset.dataUrl, '_blank', 'noopener,noreferrer'));
}
