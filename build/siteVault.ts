/**
 * Vite plugin: encrypts the signed-in part of the site at build time.
 *
 * `npm run build` builds two entries: the public one (index.html → the sign-in
 * screen) and the private one (src/site/entry.tsx → every page). The private
 * chunk is then encrypted with AES-256-GCM using a key derived from the account
 * in .env (PBKDF2-SHA-256, 600,000 rounds, random salt), written to
 * dist/vault.json and removed from the output. The username and password are
 * never written to any output file.
 *
 * The build also stops with an error if any private module ended up in a public
 * chunk, so page text can't leak into the public JavaScript by accident.
 *
 * In development the plugin serves `virtual:site-vault`, an encrypted vault that
 * holds only the account name, so signing in works the same way.
 */
import { webcrypto } from 'node:crypto';
import { resolve } from 'node:path';
import { loadEnv, type Plugin } from 'vite';

const VIRTUAL_ID = 'virtual:site-vault';
const RESOLVED_ID = '\0' + VIRTUAL_ID;

/** Imports of public chunks inside the private code get this prefix; must match src/auth/vault.ts. */
export const ASSETS_PLACEHOLDER = '__SITE_ASSETS__';

/** PBKDF2 rounds for real builds (OWASP's 2023 recommendation for PBKDF2-HMAC-SHA-256). */
export const ITERATIONS = 600_000;

/** Fixed account for automated tests only (`vitest`); never used by `npm run dev` or `npm run build`. */
export const TEST_ACCOUNT = { username: 'test-user', password: 'test-pass-123', displayName: 'Test user' };
const TEST_ITERATIONS = 1_000;

type Account = { username: string; password: string; displayName: string };

export type Vault = { v: 1; iterations: number; salt: string; iv: string; data: string };

const toBase64 = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64');

/** Encrypts `payload` (as JSON) with a key derived from the account. Same scheme as deriveKey() in src/auth/vault.ts. */
export async function sealVault(account: Pick<Account, 'username' | 'password'>, payload: unknown, iterations = ITERATIONS): Promise<Vault> {
  const { subtle } = webcrypto;
  const salt = webcrypto.getRandomValues(new Uint8Array(16));
  const iv = webcrypto.getRandomValues(new Uint8Array(12));
  const secret = new TextEncoder().encode(`${account.username.trim().toLowerCase()}\n${account.password}`);
  const base = await subtle.importKey('raw', secret, 'PBKDF2', false, ['deriveKey']);
  const key = await subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt'],
  );
  const data = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(payload))));
  return { v: 1, iterations, salt: toBase64(salt), iv: toBase64(iv), data: toBase64(data) };
}

function readAccount(mode: string, root: string): Account {
  if (mode === 'test') return TEST_ACCOUNT;
  const env = loadEnv(mode, root, 'SITE_');
  const username = env.SITE_USERNAME?.trim().toLowerCase();
  const password = env.SITE_PASSWORD;
  if (!username || !password) {
    throw new Error(
      '[site-vault] No account set. Add SITE_USERNAME and SITE_PASSWORD to a .env file in the project folder ' +
        '(copy .env.example), or set them as environment variables on your hosting.',
    );
  }
  if (/\s/.test(username)) throw new Error('[site-vault] SITE_USERNAME must not contain spaces.');
  return { username, password, displayName: env.SITE_DISPLAY_NAME?.trim() || username };
}

export default function siteVault(): Plugin {
  let account: Account;
  let isBuild = false;
  let isTest = false;
  let devVault: Promise<Vault> | null = null;

  return {
    name: 'site-vault',

    config(config, { command }) {
      // True only for the dev server and tests. Decided by the command, not by
      // NODE_ENV, so a build can never ship the development loader.
      const define = { __SITE_VAULT_DEV__: JSON.stringify(command !== 'build') };
      if (command !== 'build') return { define };
      const root = resolve(config.root ?? process.cwd());
      return {
        define,
        build: {
          rollupOptions: {
            input: { index: resolve(root, 'index.html'), site: resolve(root, 'src/site/entry.tsx') },
            // Vite normally drops entry exports in app builds; the private entry's
            // default export (the site) is what the sign-in screen runs.
            preserveEntrySignatures: 'exports-only',
          },
        },
      };
    },

    configResolved(config) {
      isBuild = config.command === 'build';
      isTest = config.mode === 'test';
      account = readAccount(config.mode, config.root);
    },

    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined;
    },

    async load(id) {
      if (id !== RESOLVED_ID) return;
      if (isBuild) return 'export default null;'; // production reads dist/vault.json instead
      devVault ??= sealVault(
        account,
        { user: { username: account.username, displayName: account.displayName } },
        isTest ? TEST_ITERATIONS : ITERATIONS,
      );
      return `export default ${JSON.stringify(await devVault)};`;
    },

    async generateBundle(_options, bundle) {
      const chunks = Object.values(bundle).filter((f) => f.type === 'chunk');
      const site = chunks.find((c) => c.isEntry && c.name === 'site');
      const main = chunks.find((c) => c.isEntry && c.name === 'index');
      if (!site || !main?.facadeModuleId) return this.error('Could not find the public and private entries.');

      if (site.dynamicImports.length > 0) {
        this.error(`The private site must not use import(): it would create unencrypted chunks (${site.dynamicImports.join(', ')}).`);
      }
      if (site.viteMetadata?.importedCss.size) {
        this.error('The private site must not import CSS files of its own: put styles in src/index.css.');
      }

      // Everything the public entry reaches with static imports is public by design.
      // Any other module found in a public chunk would be private code leaking out.
      const publicIds = new Set<string>();
      const stack = [main.facadeModuleId];
      while (stack.length) {
        const id = stack.pop()!;
        if (publicIds.has(id)) continue;
        publicIds.add(id);
        stack.push(...(this.getModuleInfo(id)?.importedIds ?? []));
      }
      for (const chunk of chunks) {
        if (chunk === site) continue;
        const leaked = Object.entries(chunk.modules)
          .filter(([id, info]) => info.renderedLength > 0 && !publicIds.has(id))
          .map(([id]) => id);
        if (leaked.length) this.error(`Private code ended up in the public file ${chunk.fileName}: ${leaked.join(', ')}`);
      }

      const code = site.code.replace(/(["'])\.\/([\w.-]+\.js)\1/g, `$1${ASSETS_PLACEHOLDER}/$2$1`);
      const vault = await sealVault(account, { user: { username: account.username, displayName: account.displayName }, code });

      delete bundle[site.fileName];
      if (site.sourcemapFileName) delete bundle[site.sourcemapFileName];
      this.emitFile({ type: 'asset', fileName: 'vault.json', source: JSON.stringify(vault) });
    },
  };
}
