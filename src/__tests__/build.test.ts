// @vitest-environment node
/**
 * Runs a real production build with a throwaway account and checks the output:
 * the public files must not contain the account or any page text, and the
 * vault must open with the account and only with it.
 */
import { existsSync, mkdtempSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { build } from 'vite';
import { deriveKey, openVault, type Vault } from '@/auth/vault';
import { content } from '@/site/content';

const ACCOUNT = { username: 'build-check', password: 'Correct-Horse-Battery-9', displayName: 'Build Checker' };
const outDir = mkdtempSync(join(tmpdir(), 'site-build-'));
const saved = { ...process.env };

/** Every file of the build except the vault, as text. */
function publicFiles(dir = outDir): [string, string][] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return publicFiles(path);
    return name === 'vault.json' ? [] : [[path.slice(outDir.length + 1), readFileSync(path, 'latin1')] as [string, string]];
  });
}

beforeAll(async () => {
  // Environment variables take priority over the project's .env file.
  process.env.SITE_USERNAME = ACCOUNT.username;
  process.env.SITE_PASSWORD = ACCOUNT.password;
  process.env.SITE_DISPLAY_NAME = ACCOUNT.displayName;
  await build({
    configFile: resolve(process.cwd(), 'vite.config.ts'),
    mode: 'production',
    logLevel: 'silent',
    build: { outDir, emptyOutDir: true },
  });
}, 120_000);

afterAll(() => {
  process.env = { ...saved };
});

describe('production build', () => {
  it('writes the encrypted vault next to the site', () => {
    expect(existsSync(join(outDir, 'vault.json'))).toBe(true);
    expect(existsSync(join(outDir, 'index.html'))).toBe(true);
  });

  it('puts neither the username, the password nor the display name in any public file', () => {
    for (const [file, text] of publicFiles()) {
      for (const secret of [ACCOUNT.username, ACCOUNT.password, ACCOUNT.displayName]) {
        expect(text.includes(secret), `"${secret}" found in ${file}`).toBe(false);
      }
    }
  });

  it('keeps the page text, projects and contact details out of the public files', () => {
    const privateText = [
      content.en.aboutIntro.slice(0, 40),
      content.en.achievements[0].title,
      content.ru.aboutTitle,
      'Discrete Mathematics',
      'Mathematical logic',
      'd_cherepkov@kbtu.kz',
      'Image-to-text extractor',
      'Well-formed formula checker',
    ];
    for (const [file, text] of publicFiles()) {
      for (const snippet of privateText) {
        expect(text.includes(snippet), `"${snippet}" found in ${file}`).toBe(false);
      }
    }
  });

  it('opens the vault with the account and gets the whole site', async () => {
    const vault = JSON.parse(readFileSync(join(outDir, 'vault.json'), 'utf8')) as Vault;
    const contents = await openVault(await deriveKey(ACCOUNT.username, ACCOUNT.password, vault), vault);
    expect(contents.user).toEqual({ username: ACCOUNT.username, displayName: ACCOUNT.displayName });
    expect(contents.code).toContain('Discrete Mathematics');
    expect(contents.code).toContain('d_cherepkov@kbtu.kz');
    expect(contents.code).toMatch(/export\s*\{/); // the site component is exported for the loader
  });

  it('does not open the vault with a wrong password', async () => {
    const vault = JSON.parse(readFileSync(join(outDir, 'vault.json'), 'utf8')) as Vault;
    await expect(openVault(await deriveKey(ACCOUNT.username, 'Correct-Horse-Battery-8', vault), vault)).rejects.toThrow();
  });
});
