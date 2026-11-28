import type { ComponentType } from 'react';

/**
 * The encrypted site ("vault").
 *
 * At build time, build/siteVault.ts encrypts the private part of the site
 * (every page, its text and code) with AES-256-GCM. The key is derived from the
 * username and password with PBKDF2-SHA-256 and a random salt, so the public
 * JavaScript contains neither the credentials nor anything derived from them
 * that could be compared against a guess without doing the full key derivation.
 *
 * Signing in = deriving the key from what the visitor typed and decrypting the
 * vault. A wrong username or password simply fails to decrypt.
 */

export type Vault = {
  v: 1;
  iterations: number;
  /** base64 */
  salt: string;
  /** base64 */
  iv: string;
  /** base64: AES-GCM ciphertext followed by its 16-byte tag */
  data: string;
};

export type SiteUser = { username: string; displayName: string };

/** What the vault holds once decrypted. `code` is missing in development, where the site is loaded directly. */
export type VaultContents = { user: SiteUser; code?: string };

/** Must match ASSETS_PLACEHOLDER in build/siteVault.ts. */
const ASSETS_PLACEHOLDER = '__SITE_ASSETS__';

/** Usernames are case-insensitive and ignore surrounding spaces. */
export const normalizeUsername = (username: string) => username.trim().toLowerCase();

const fromBase64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** Derives the vault key from what the visitor typed. Deliberately slow (PBKDF2), to make guessing expensive. */
export async function deriveKey(username: string, password: string, vault: Vault): Promise<CryptoKey> {
  const secret = new TextEncoder().encode(`${normalizeUsername(username)}\n${password}`);
  const base = await crypto.subtle.importKey('raw', secret, 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(vault.salt), iterations: vault.iterations },
    base,
    { name: 'AES-GCM', length: 256 },
    false, // not extractable: the key can be used, but never read back out
    ['decrypt'],
  );
}

/** Decrypts the vault. Throws if the key is wrong (wrong username or password) or the vault was tampered with. */
export async function openVault(key: CryptoKey, vault: Vault): Promise<VaultContents> {
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(vault.iv) }, key, fromBase64(vault.data));
  return JSON.parse(new TextDecoder().decode(plain)) as VaultContents;
}

let vaultRequest: Promise<Vault> | null = null;

/** The encrypted vault: vault.json next to the site in production, generated on the fly in development. */
export function getVault(): Promise<Vault> {
  vaultRequest ??= fetchVault().catch((err) => {
    vaultRequest = null; // allow a retry, e.g. after a network error
    throw err;
  });
  return vaultRequest;
}

async function fetchVault(): Promise<Vault> {
  if (__SITE_VAULT_DEV__) {
    const vault = (await import('virtual:site-vault')).default;
    if (!vault) throw new Error('No development vault');
    return vault;
  }
  const res = await fetch(`${import.meta.env.BASE_URL}vault.json`, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`vault.json: HTTP ${res.status}`);
  return (await res.json()) as Vault;
}

/** Runs the decrypted site code and returns the signed-in site's root component. */
export async function loadSite(contents: VaultContents): Promise<ComponentType> {
  if (__SITE_VAULT_DEV__) return (await import('@/site/entry')).default;
  if (!contents.code) throw new Error('The vault holds no site code');

  // The private code imports shared code (React, the login's helpers) from the
  // public chunks; point those imports at the real files next to this one.
  const assets = new URL('./', import.meta.url).href;
  const code = contents.code.split(`${ASSETS_PLACEHOLDER}/`).join(assets);
  const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
  try {
    const mod = (await import(/* @vite-ignore */ url)) as { default: ComponentType };
    return mod.default;
  } finally {
    URL.revokeObjectURL(url);
  }
}
