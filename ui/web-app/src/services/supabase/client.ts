import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

export const supabaseUrl = url;
export const supabaseAnonKey = anonKey;

/**
 * The anon key is intentionally public. Never put a service-role key in a
 * VITE_* variable: every VITE variable is shipped to the browser.
 */
export const isSupabaseConfigured = !!(url && anonKey);

interface DesktopSessionBridge {
  get: (key: string) => Promise<string | null>;
  set: (key: string, value: string) => Promise<boolean>;
  remove: (key: string) => Promise<boolean>;
}

const desktopSession =
  typeof window !== 'undefined'
    ? (window as unknown as { vectorDesktop?: { session?: DesktopSessionBridge } }).vectorDesktop
        ?.session
    : undefined;

/**
 * A refresh rotates both the access and refresh tokens. If the app is killed
 * between the two storage writes, one copy is older than the other. The copy
 * with the later expiry is the one Supabase will still accept.
 */
function freshestSession(a: string | null, b: string | null): string | null {
  if (a == null) return b;
  if (b == null) return a;
  try {
    const aExpiry = Number(JSON.parse(a)?.expires_at) || 0;
    const bExpiry = Number(JSON.parse(b)?.expires_at) || 0;
    if (aExpiry || bExpiry) return bExpiry > aExpiry ? b : a;
  } catch {
    // Not a JSON session value; the file copy wins.
  }
  return a;
}

/**
 * The desktop app runs from file://, where Chromium occasionally discards the
 * localStorage backing store. Mirror Supabase auth into the encrypted session
 * file exposed by the Electron preload so the user stays signed in.
 */
const authStorage = desktopSession
  ? {
      async getItem(key: string) {
        const backedUp = await desktopSession.get(key);
        let local: string | null = null;
        try {
          local = localStorage.getItem(key);
        } catch {
          local = null;
        }
        const chosen = freshestSession(backedUp, local);
        if (chosen == null) return null;
        // Re-seed both copies after a crash so the app and Supabase keep
        // seeing the same, newest session.
        try {
          localStorage.setItem(key, chosen);
        } catch {
          // ignore
        }
        if (chosen !== backedUp) {
          try {
            await desktopSession.set(key, chosen);
          } catch {
            // ignore
          }
        }
        return chosen;
      },
      async setItem(key: string, value: string) {
        try {
          localStorage.setItem(key, value);
        } catch {
          // The backup below is still written.
        }
        await desktopSession.set(key, value);
      },
      async removeItem(key: string) {
        try {
          localStorage.removeItem(key);
        } catch {
          // ignore
        }
        await desktopSession.remove(key);
      },
    }
  : undefined;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        ...(authStorage ? { storage: authStorage } : {}),
      },
    })
  : null;

export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to ui/web-app/.env.local.'
    );
  }
  return supabase;
}
