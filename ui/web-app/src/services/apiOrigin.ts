/**
 * The desktop shell runs from file://. Relative API paths would resolve to
 * file:///C:/api/... and fail, so every server route goes through the public
 * website origin there. The browser keeps using its own origin.
 */
export const API_ORIGIN =
  typeof window !== 'undefined' && /^https?:/i.test(window.location.origin)
    ? window.location.origin
    : 'https://www.vectorco.in';

export function apiUrl(path: string): string {
  return `${API_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;
}
