import type { Project, ProjectStatus } from '../types/projects.ts';
import { isTrashExpired } from './trashRetention.ts';
import { notificationService } from './notifications.ts';
import { supabase } from './supabase/client.ts';
import { recordProjectCreated } from './entitlements.ts';
import { LIBRARY_PROJECT_MARKER } from './projectMarkers.ts';

const LOCAL_KEY = 'vector_projects_v1';
const CACHE_PREFIX = 'vector_projects_cache_v1_';

interface ProjectRow {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  created_at: string;
  updated_at: string;
}

function fromRow(row: ProjectRow): Project {
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    description: row.description || '',
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function readLocal(): Project[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocal(projects: Project[]): void {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(projects));
  } catch {
    // Local mode is best-effort.
  }
}

function readCache(userId: string): Project[] {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${userId}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCache(userId: string, projects: Project[]): void {
  try {
    localStorage.setItem(`${CACHE_PREFIX}${userId}`, JSON.stringify(projects));
  } catch {
    // Offline cache is best-effort.
  }
}

export const projectService = {
  async list(userId: string | null): Promise<Project[]> {
    let list: Project[] = readLocal();
    if (supabase && userId) {
      // Offline or flaky network: use the last cloud list instead of an empty
      // workspace. Canvas and local drafts remain usable.
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        const cached = readCache(userId);
        if (cached.length) list = cached;
      } else {
        try {
          const { data, error } = await supabase
            .from('projects')
            .select('id, owner_id, name, description, status, created_at, updated_at')
            .order('updated_at', { ascending: false });
          if (error) throw new Error(error.message);
          list = (data || [])
            .map((row) => fromRow(row as ProjectRow))
            .filter((project) => project.description !== LIBRARY_PROJECT_MARKER);
          writeCache(userId, list);
        } catch (error) {
          const cached = readCache(userId);
          if (!cached.length) throw error;
          list = cached;
        }
      }
    }

    // The trash promises 30 days. Enforce it whenever projects load so the
    // window holds even if nobody ever opens the Trash tab.
    const expired = list.filter(
      (project) => project.status === 'archived' && isTrashExpired(project.updatedAt),
    );
    if (!expired.length) return list;
    let removed = 0;
    for (const project of expired) {
      try {
        await projectService.remove(userId, project.id);
        removed += 1;
      } catch {
        // Retry on the next load; a failed delete must not block the app.
      }
    }
    if (removed) {
      notificationService.push({
        kind: 'system',
        title: `${removed} project${removed === 1 ? '' : 's'} deleted from trash`,
        body: 'Projects stay in trash for 30 days, then they are deleted automatically.',
      });
    }
    const expiredIds = new Set(expired.map((project) => project.id));
    return list.filter((project) => !expiredIds.has(project.id));
  },

  async create(userId: string | null, name: string, description = ''): Promise<Project> {
    const trimmed = name.trim();
    if (!trimmed) throw new Error('Project name is required.');
    recordProjectCreated();
    if (!supabase || !userId) {
      const now = new Date().toISOString();
      const project: Project = {
        id: crypto.randomUUID(),
        ownerId: 'local',
        name: trimmed,
        description: description.trim(),
        status: 'active',
        createdAt: now,
        updatedAt: now,
      };
      const projects = [project, ...readLocal()];
      writeLocal(projects);
      return project;
    }
    const { data, error } = await supabase
      .from('projects')
      .insert({ owner_id: userId, name: trimmed, description: description.trim() })
      .select('id, owner_id, name, description, status, created_at, updated_at')
      .single();
    if (error) throw new Error(error.message);
    const project = fromRow(data as ProjectRow);
    writeCache(userId, [project, ...readCache(userId).filter((item) => item.id !== project.id)]);
    return project;
  },

  async update(userId: string | null, projectId: string, patch: { name?: string; description?: string; status?: ProjectStatus }): Promise<Project> {
    if (!supabase || !userId) {
      const projects = readLocal();
      const index = projects.findIndex((project) => project.id === projectId);
      if (index < 0) throw new Error('Project not found.');
      const next: Project = {
        ...projects[index],
        ...patch,
        name: patch.name?.trim() || projects[index].name,
        updatedAt: new Date().toISOString(),
      };
      projects[index] = next;
      writeLocal(projects);
      return next;
    }
    const { data, error } = await supabase
      .from('projects')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', projectId)
      .select('id, owner_id, name, description, status, created_at, updated_at')
      .single();
    if (error) throw new Error(error.message);
    const project = fromRow(data as ProjectRow);
    writeCache(userId, readCache(userId).map((item) => (item.id === project.id ? project : item)));
    return project;
  },

  async remove(userId: string | null, projectId: string): Promise<void> {
    if (!supabase || !userId) {
      writeLocal(readLocal().filter((project) => project.id !== projectId));
      return;
    }
    const { error } = await supabase.from('projects').delete().eq('id', projectId);
    if (error) throw new Error(error.message);
    writeCache(userId, readCache(userId).filter((project) => project.id !== projectId));
  },
};
