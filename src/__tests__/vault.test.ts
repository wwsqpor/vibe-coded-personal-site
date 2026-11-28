// @vitest-environment node
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import siteVault, { ITERATIONS, sealVault } from '../../build/siteVault';
import { deriveKey, normalizeUsername, openVault, type Vault } from '@/auth/vault';
import { LOCKOUT_SECONDS, MAX_ATTEMPTS, REMEMBER_ME_DAYS, SESSION_HOURS } from '@/auth/config';

const account = { username: 'guest', password: 'Welcome2026' };
const payload = { user: { username: 'guest', displayName: 'Guest' }, code: 'export default 1;' };
const FAST = 1_000; // fewer rounds keep these tests quick; the scheme is the same

const open = async (vault: Vault, username: string, password: string) =>
  openVault(await deriveKey(username, password, vault), vault);

describe('sealing (build) and opening (browser)', () => {
  it('opens with the right username and password', async () => {
    const vault = await sealVault(account, payload, FAST);
    expect(await open(vault, 'guest', 'Welcome2026')).toEqual(payload);
  });

  it('treats the username as case-insensitive and trims it, but the password as exact', async () => {
    const vault = await sealVault({ username: ' Guest ', password: 'Welcome2026' }, payload, FAST);
    expect(await open(vault, 'GUEST', 'Welcome2026')).toEqual(payload);
    await expect(open(vault, 'guest', 'welcome2026')).rejects.toThrow();
    await expect(open(vault, 'guest', 'Welcome2026 ')).rejects.toThrow();
  });

  it.each([
    ['a wrong password', 'guest', 'Welcome2025'],
    ['a wrong username', 'guests', 'Welcome2026'],
    ['the username and password swapped', 'Welcome2026', 'guest'],
    ['empty fields', '', ''],
  ])('does not open with %s', async (_label, username, password) => {
    const vault = await sealVault(account, payload, FAST);
    await expect(open(vault, username, password)).rejects.toThrow();
  });

  it('does not open if a single byte was changed', async () => {
    const vault = await sealVault(account, payload, FAST);
    const bytes = Buffer.from(vault.data, 'base64');
    bytes[5] ^= 1;
    await expect(open({ ...vault, data: bytes.toString('base64') }, 'guest', 'Welcome2026')).rejects.toThrow();
  });

  it('uses a fresh salt and IV every time, so two builds never look alike', async () => {
    const a = await sealVault(account, payload, FAST);
    const b = await sealVault(account, payload, FAST);
    expect(a.salt).not.toBe(b.salt);
    expect(a.iv).not.toBe(b.iv);
    expect(a.data).not.toBe(b.data);
  });

  it('contains neither the username nor the password', async () => {
    const text = JSON.stringify(await sealVault(account, payload, FAST));
    expect(text).not.toContain('guest');
    expect(text).not.toContain('Welcome2026');
    expect(text).not.toContain(Buffer.from('Welcome2026').toString('base64'));
  });

  it('uses 600,000 PBKDF2 rounds for real builds', async () => {
    expect(ITERATIONS).toBeGreaterThanOrEqual(600_000);
    const vault = await sealVault(account, payload);
    expect(vault.iterations).toBe(ITERATIONS);
  });

  it('normalizes usernames the same way on both sides', () => {
    expect(normalizeUsername('  MiXeD-Case ')).toBe('mixed-case');
  });
});

describe('account settings (.env)', () => {
  const saved = { ...process.env };
  afterEach(() => {
    process.env = { ...saved };
  });

  const configure = (root: string, mode = 'production') => {
    const plugin = siteVault();
    const hook = plugin.configResolved as unknown as (c: object) => void;
    hook({ mode, root, command: 'build' });
  };
  const folderWith = (env?: string) => {
    const dir = mkdtempSync(join(tmpdir(), 'site-env-'));
    if (env !== undefined) writeFileSync(join(dir, '.env'), env);
    return dir;
  };

  it('stops the build with a clear message when no account is set', () => {
    delete process.env.SITE_USERNAME;
    delete process.env.SITE_PASSWORD;
    expect(() => configure(folderWith())).toThrow(/SITE_USERNAME and SITE_PASSWORD/);
    expect(() => configure(folderWith('SITE_USERNAME=guest\n'))).toThrow(/SITE_PASSWORD/);
    expect(() => configure(folderWith('SITE_PASSWORD=x\n'))).toThrow(/SITE_USERNAME/);
  });

  it('refuses a username with spaces inside', () => {
    expect(() => configure(folderWith('SITE_USERNAME=my guest\nSITE_PASSWORD=x\n'))).toThrow(/spaces/);
  });

  it('accepts an account from .env or from environment variables', () => {
    expect(() => configure(folderWith('SITE_USERNAME=guest\nSITE_PASSWORD=Welcome2026\n'))).not.toThrow();
    process.env.SITE_USERNAME = 'guest';
    process.env.SITE_PASSWORD = 'Welcome2026';
    expect(() => configure(folderWith())).not.toThrow();
  });

  it('never needs the real account in tests', () => {
    delete process.env.SITE_USERNAME;
    expect(() => configure(folderWith(), 'test')).not.toThrow();
  });
});

describe('sign-in settings', () => {
  it('are sensible', () => {
    expect(REMEMBER_ME_DAYS).toBeGreaterThan(0);
    expect(SESSION_HOURS).toBeGreaterThan(0);
    expect(MAX_ATTEMPTS).toBeGreaterThanOrEqual(1);
    expect(LOCKOUT_SECONDS).toBeGreaterThan(0);
  });
});
