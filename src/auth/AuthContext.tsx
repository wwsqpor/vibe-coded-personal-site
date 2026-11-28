import { createContext, useCallback, useContext, useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { deriveKey, getVault, loadSite, openVault, type SiteUser } from '@/auth/vault';
import { clearKey, loadKey, saveKey } from '@/auth/keyStore';
import { transition } from '@/lib/transition';

export type LoginResult = 'ok' | 'invalid' | 'unavailable';

type Session = { status: 'checking' | 'signed-out' } | { status: 'signed-in'; user: SiteUser; Site: ComponentType };

type AuthState = {
  status: Session['status'];
  user: SiteUser | null;
  /** The signed-in site, decrypted from the vault. Null until signed in. */
  Site: ComponentType | null;
  login: (username: string, password: string, remember: boolean) => Promise<LoginResult>;
  logout: () => void;
};

const AuthContext = createContext<AuthState | null>(null);

/** Opens the site with a key saved on this device, if there is one that still works. */
async function restore(): Promise<Session> {
  const key = await loadKey().catch(() => null);
  if (!key) return { status: 'signed-out' };
  try {
    const vault = await getVault();
    let contents;
    try {
      contents = await openVault(key, vault);
    } catch {
      // The site was rebuilt with a different password: the old key is useless.
      await clearKey().catch(() => {});
      return { status: 'signed-out' };
    }
    return { status: 'signed-in', user: contents.user, Site: await loadSite(contents) };
  } catch {
    return { status: 'signed-out' }; // e.g. offline: keep the key, ask to sign in for now
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>({ status: 'checking' });

  useEffect(() => {
    let cancelled = false;
    restore().then((s) => {
      if (!cancelled) setSession((current) => (current.status === 'checking' ? s : current));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (username: string, password: string, remember: boolean): Promise<LoginResult> => {
    let vault;
    try {
      vault = await getVault();
    } catch {
      return 'unavailable';
    }

    let key: CryptoKey;
    let contents;
    try {
      key = await deriveKey(username, password, vault);
      contents = await openVault(key, vault);
    } catch {
      return 'invalid'; // the key didn't decrypt the vault: wrong username or password
    }

    let Site: ComponentType;
    try {
      Site = await loadSite(contents);
    } catch {
      return 'unavailable';
    }

    await saveKey(key, remember).catch(() => {}); // still signed in for this page if storage fails
    transition('auth', () => setSession({ status: 'signed-in', user: contents.user, Site }));
    return 'ok';
  }, []);

  const logout = useCallback(() => {
    void clearKey().catch(() => {});
    transition('auth', () => setSession({ status: 'signed-out' }));
  }, []);

  const value: AuthState = {
    status: session.status,
    user: session.status === 'signed-in' ? session.user : null,
    Site: session.status === 'signed-in' ? session.Site : null,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
