/** Development-only module made by build/siteVault.ts: the encrypted vault (null in production builds). */
declare module 'virtual:site-vault' {
  const vault: import('./auth/vault').Vault | null;
  export default vault;
}

/** Set by build/siteVault.ts: true on the dev server and in tests, false in `npm run build`. */
declare const __SITE_VAULT_DEV__: boolean;
