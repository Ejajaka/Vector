/**
 * Puter builder helpers.
 *
 * The filename is retained for backwards compatibility with existing imports
 * and stored project keys. All builder navigation now targets Puter; legacy
 * Base44 builder URLs are deliberately rejected.
 */

export const BASE44_DEFAULT_URL = 'https://builder.puter.com';

const PAGE_KEY_PREFIX = 'vector_project_base44_page_';
const GUARD_KEY = 'vector_base44_guard_dismissed_v1';

function pageKey(projectId: string): string {
  return `${PAGE_KEY_PREFIX}${projectId}`;
}

function isPuterUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return false;
    return /(^|\.)puter\.(com|site)$/i.test(url.hostname);
  } catch {
    return false;
  }
}

/**
 * The embedded builder shows its own social buttons, so Vector points people at
 * the email form first. Once the person clicks inside the frame the pointer has
 * done its job and the hint is gone for good — on every project.
 */
export function readBase44GuardDismissed(): boolean {
  try {
    return localStorage.getItem(GUARD_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveBase44GuardDismissed(): void {
  try {
    localStorage.setItem(GUARD_KEY, '1');
  } catch {
    // ignore
  }
}

/** The exact Puter page this project should embed and open. */
export function readBase44PageUrl(projectId: string): string {
  try {
    const explicit = localStorage.getItem(pageKey(projectId));
    if (explicit && isPuterUrl(explicit)) return explicit;
  } catch {
    // Storage is best effort; fall back to the Puter builder.
  }
  return BASE44_DEFAULT_URL;
}

export function saveBase44PageUrl(projectId: string, url: string): string {
  const next = url.trim();
  if (!isPuterUrl(next)) return readBase44PageUrl(projectId);
  try {
    localStorage.setItem(pageKey(projectId), next);
  } catch {
    // ignore
  }
  return next;
}
