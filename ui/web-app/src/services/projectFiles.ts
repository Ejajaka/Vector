/**
 * Project-folder files.
 *
 * The local copy in `vector_project_files_<id>` keeps the project usable
 * offline. Signed-in users also upload the blob to the private
 * `requirement-documents` bucket under the project id and keep the metadata in
 * `project_memory`, so the same files open on web and desktop.
 */

import type { ProjectFile } from '../types/projectFiles.ts';
import { loadProjectMemory, saveProjectMemory } from './projectMemory.ts';
import { supabase } from './supabase/client.ts';

const BUCKET = 'requirement-documents';
const MEMORY_KEY = 'project_files_v1';
const MIGRATION_PREFIX = 'vector_project_files_cloud_migrated_v1_';
const MAX_CLOUD_BYTES = 25 * 1024 * 1024;

interface CloudFile {
  id: string;
  name: string;
  type: string;
  size: number;
  storagePath: string;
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

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function safeName(name: string): string {
  const cleaned = (name || 'file')
    .replace(/[^\w.\- ]+/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(-100);
  return cleaned || 'file';
}

async function readManifest(projectId: string): Promise<CloudFile[] | null> {
  try {
    const value = await loadProjectMemory<CloudFile[]>(projectId, MEMORY_KEY, []);
    return Array.isArray(value) ? value : [];
  } catch {
    return null;
  }
}

async function writeManifest(projectId: string, files: CloudFile[]): Promise<void> {
  try {
    await saveProjectMemory(projectId, MEMORY_KEY, files);
  } catch {
    // Offline: the local copy remains authoritative until the next sync.
  }
}

async function uploadFile(
  projectId: string,
  file: ProjectFile,
): Promise<CloudFile | null> {
  if (!supabase || !file.dataUrl.startsWith('data:')) return null;
  if (file.size > MAX_CLOUD_BYTES) return null;
  const storagePath = `${projectId}/files/${file.id}/${safeName(file.name)}`;
  try {
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(storagePath, dataUrlToBlob(file.dataUrl), {
        upsert: true,
        contentType: file.type || undefined,
      });
    if (error) return null;
    return {
      id: file.id,
      name: file.name,
      type: file.type,
      size: file.size,
      storagePath,
    };
  } catch {
    return null;
  }
}

/**
 * Merge cloud files into the local list. On the first signed-in sync the
 * existing local files are uploaded; after that, an item missing from the
 * cloud manifest is treated as deleted on another device unless it is still
 * waiting to upload.
 */
export async function syncProjectFiles(
  projectId: string,
  local: ProjectFile[],
): Promise<ProjectFile[]> {
  if (!supabase || !projectId) return local;
  const manifest = await readManifest(projectId);
  if (!manifest) return local;

  const byId = new Map(manifest.map((file) => [file.id, file]));
  const next: ProjectFile[] = [];
  let changed = false;

  const migrationKey = `${MIGRATION_PREFIX}${projectId}`;
  let migrated = false;
  try {
    migrated = localStorage.getItem(migrationKey) === 'done';
  } catch {
    migrated = false;
  }

  for (const file of local) {
    const isNew = !byId.has(file.id) && (file.pendingUpload || !migrated);
    if (isNew && !file.storagePath && file.dataUrl.startsWith('data:')) {
      const uploaded = await uploadFile(projectId, file);
      if (uploaded) {
        byId.set(uploaded.id, uploaded);
        changed = true;
        next.push({ ...file, storagePath: uploaded.storagePath, pendingUpload: false });
        continue;
      }
      next.push({ ...file, pendingUpload: true });
      continue;
    }
    if (byId.has(file.id)) {
      next.push({ ...file, storagePath: byId.get(file.id)?.storagePath, pendingUpload: false });
    } else if (file.pendingUpload) {
      next.push(file);
    }
    // Otherwise it was deleted on another device: drop the stale local copy.
  }

  for (const record of byId.values()) {
    if (next.some((file) => file.id === record.id)) continue;
    try {
      const { data, error } = await supabase.storage.from(BUCKET).download(record.storagePath);
      if (error || !data) continue;
      const dataUrl = await blobToDataUrl(data);
      next.push({
        id: record.id,
        name: record.name,
        type: record.type,
        size: record.size,
        dataUrl,
        storagePath: record.storagePath,
        pendingUpload: false,
      });
      changed = true;
    } catch {
      // A missing object should not blank the whole project folder.
    }
  }

  if (changed) await writeManifest(projectId, [...byId.values()]);
  if (!migrated) {
    try {
      localStorage.setItem(migrationKey, 'done');
    } catch {
      // ignore
    }
  }

  return next.sort((a, b) => (a.id < b.id ? 1 : -1));
}

export async function addProjectFilesCloud(
  projectId: string,
  files: ProjectFile[],
): Promise<void> {
  if (!supabase || !projectId || !files.length) return;
  const manifest = await readManifest(projectId);
  if (!manifest) return;
  const byId = new Map(manifest.map((file) => [file.id, file]));
  let changed = false;
  for (const file of files) {
    if (byId.has(file.id) || !file.dataUrl.startsWith('data:')) continue;
    const uploaded = await uploadFile(projectId, file);
    if (uploaded) {
      byId.set(uploaded.id, uploaded);
      changed = true;
    }
  }
  if (changed) await writeManifest(projectId, [...byId.values()]);
}

export async function removeProjectFileCloud(projectId: string, fileId: string): Promise<void> {
  if (!supabase || !projectId) return;
  const manifest = await readManifest(projectId);
  if (!manifest) return;
  const entry = manifest.find((file) => file.id === fileId);
  if (!entry) return;
  try {
    await supabase.storage.from(BUCKET).remove([entry.storagePath]);
  } catch {
    // Remove the metadata anyway so the file stops reappearing.
  }
  await writeManifest(
    projectId,
    manifest.filter((file) => file.id !== fileId),
  );
}
