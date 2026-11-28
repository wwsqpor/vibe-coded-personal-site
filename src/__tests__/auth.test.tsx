import { act, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth, type LoginResult } from '@/auth/AuthContext';
import { REMEMBER_ME_DAYS, SESSION_HOURS } from '@/auth/config';
import { deriveKey, getVault } from '@/auth/vault';
import { loadKey, saveKey } from '@/auth/keyStore';
import { ACCOUNT, seedSession } from '@/test/utils';

let auth: ReturnType<typeof useAuth>;

function Capture() {
  auth = useAuth();
  return (
    <p data-testid="user">
      {auth.status}:{auth.user ? `${auth.user.username}|${auth.user.displayName}` : 'none'}
    </p>
  );
}
const shown = () => screen.getByTestId('user').textContent;

/** Mounts the provider and waits until it has finished checking for a saved sign-in. */
async function mount() {
  const result = render(
    <AuthProvider>
      <Capture />
    </AuthProvider>,
  );
  await waitFor(() => expect(shown()).not.toMatch(/^checking/));
  return result;
}

async function login(username: string, password: string, remember = false) {
  let result: LoginResult = 'invalid';
  await act(async () => {
    result = await auth.login(username, password, remember);
  });
  return result;
}

/** A new page load in the same tab: unmount and mount again. */
async function reload(view: Awaited<ReturnType<typeof mount>>) {
  view.unmount();
  return mount();
}

const SIGNED_IN = `signed-in:${ACCOUNT.username}|${ACCOUNT.displayName}`;
const SIGNED_OUT = 'signed-out:none';
const DAY = 86_400_000;
const HOUR = 3_600_000;

describe('signing in', () => {
  it('starts signed out when nothing is saved', async () => {
    await mount();
    expect(shown()).toBe(SIGNED_OUT);
  });

  it('opens the site with the right username and password', async () => {
    await mount();
    expect(await login(ACCOUNT.username, ACCOUNT.password)).toBe('ok');
    expect(shown()).toBe(SIGNED_IN);
    expect(typeof auth.Site).toBe('function');
  });

  it('accepts the username in any case and with spaces around it', async () => {
    await mount();
    expect(await login('  TEST-User ', ACCOUNT.password)).toBe('ok');
    expect(shown()).toBe(SIGNED_IN);
  });

  it.each([
    ['a wrong password', ACCOUNT.username, 'wrong'],
    ['the password in the wrong case', ACCOUNT.username, ACCOUNT.password.toUpperCase()],
    ['the password with an extra space', ACCOUNT.username, `${ACCOUNT.password} `],
    ['an unknown username', 'nobody', ACCOUNT.password],
    ['a username with a typo', 'test-usr', ACCOUNT.password],
    ['empty fields', '', ''],
  ])('refuses %s', async (_label, username, password) => {
    await mount();
    expect(await login(username, password)).toBe('invalid');
    expect(shown()).toBe(SIGNED_OUT);
    expect(auth.Site).toBeNull();
    expect(await loadKey()).toBeNull();
  });

  it('keeps the visitor signed in when a later attempt is wrong', async () => {
    await mount();
    await login(ACCOUNT.username, ACCOUNT.password);
    expect(await login(ACCOUNT.username, 'wrong')).toBe('invalid');
    expect(shown()).toBe(SIGNED_IN);
  });
});

describe('what is stored on the device', () => {
  it('never stores the username or password in web storage', async () => {
    await mount();
    await login(ACCOUNT.username, ACCOUNT.password, true);
    const stored = JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage });
    expect(stored).not.toContain(ACCOUNT.password);
    expect(stored).not.toContain(ACCOUNT.username);
  });

  it('keeps the key in a form that cannot be read back out', async () => {
    await mount();
    await login(ACCOUNT.username, ACCOUNT.password, true);
    const key = await loadKey();
    expect(key?.extractable).toBe(false);
    await expect(crypto.subtle.exportKey('raw', key!)).rejects.toThrow();
  });
});

describe('remember me', () => {
  it('without it: still signed in after a reload in the same tab', async () => {
    const view = await mount();
    await login(ACCOUNT.username, ACCOUNT.password, false);
    await reload(view);
    expect(shown()).toBe(SIGNED_IN);
  });

  it('without it: signed out in a new tab', async () => {
    const view = await mount();
    await login(ACCOUNT.username, ACCOUNT.password, false);
    sessionStorage.clear(); // a new tab starts with empty sessionStorage
    await reload(view);
    expect(shown()).toBe(SIGNED_OUT);
  });

  it(`without it: signed out after ${SESSION_HOURS} hours even in the same tab`, async () => {
    const view = await mount();
    await login(ACCOUNT.username, ACCOUNT.password, false);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.now() + SESSION_HOURS * HOUR + 1000);
    await reload(view);
    expect(shown()).toBe(SIGNED_OUT);
  });

  it('with it: signed in again in a new tab', async () => {
    const view = await mount();
    await login(ACCOUNT.username, ACCOUNT.password, true);
    sessionStorage.clear();
    await reload(view);
    expect(shown()).toBe(SIGNED_IN);
  });

  it(`with it: still signed in just before ${REMEMBER_ME_DAYS} days, signed out after`, async () => {
    const view = await mount();
    await login(ACCOUNT.username, ACCOUNT.password, true);
    const start = Date.now();
    vi.useFakeTimers({ toFake: ['Date'] });

    vi.setSystemTime(start + REMEMBER_ME_DAYS * DAY - HOUR);
    const again = await reload(view);
    expect(shown()).toBe(SIGNED_IN);

    vi.setSystemTime(start + REMEMBER_ME_DAYS * DAY + HOUR);
    await reload(again);
    expect(shown()).toBe(SIGNED_OUT);
    expect(await loadKey()).toBeNull(); // the expired key is deleted
  });
});

describe('a saved sign-in', () => {
  it('opens the site directly', async () => {
    await seedSession({ remember: true });
    await mount();
    expect(shown()).toBe(SIGNED_IN);
  });

  it('is forgotten when it no longer opens the site (the password was changed)', async () => {
    const staleKey = await deriveKey(ACCOUNT.username, 'the-old-password', await getVault());
    await saveKey(staleKey, true);
    await mount();
    expect(shown()).toBe(SIGNED_OUT);
    expect(await loadKey()).toBeNull();
  });
});

describe('signing out', () => {
  it('closes the site and forgets the saved key', async () => {
    const view = await mount();
    await login(ACCOUNT.username, ACCOUNT.password, true);
    act(() => auth.logout());
    expect(shown()).toBe(SIGNED_OUT);
    expect(auth.Site).toBeNull();
    await waitFor(async () => expect(await loadKey()).toBeNull());
    await reload(view);
    expect(shown()).toBe(SIGNED_OUT);
  });

  it('allows signing in again afterwards', async () => {
    await mount();
    await login(ACCOUNT.username, ACCOUNT.password, true);
    act(() => auth.logout());
    expect(await login(ACCOUNT.username, ACCOUNT.password, false)).toBe('ok');
    expect(shown()).toBe(SIGNED_IN);
  });
});

describe('edge cases', () => {
  it('still signs in when browser storage is blocked (for this page only)', async () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(window, 'sessionStorage', 'get').mockImplementation(() => {
      throw new Error('blocked');
    });
    await mount();
    expect(await login(ACCOUNT.username, ACCOUNT.password, false)).toBe('ok');
    expect(shown()).toBe(SIGNED_IN);
  });

  it('explains the mistake when useAuth is used outside the provider', () => {
    // The thrown error is expected here: keep it out of the test output.
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const quiet = (e: ErrorEvent) => e.preventDefault();
    window.addEventListener('error', quiet);
    expect(() => render(<Capture />)).toThrow(/AuthProvider/);
    window.removeEventListener('error', quiet);
  });
});
