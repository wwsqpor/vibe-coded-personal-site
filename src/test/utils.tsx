import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppProvider } from '@/state/AppContext';
import { AuthProvider } from '@/auth/AuthContext';
import { deriveKey, getVault } from '@/auth/vault';
import { saveKey } from '@/auth/keyStore';
import { ui, type Lang, type Ui } from '@/i18n';
import { content, type Content } from '@/site/content';

/** Reduced motion is on by default in tests; turn it off to test an animation. */
export function setReducedMotion(on: boolean) {
  (globalThis as unknown as { __reducedMotion: boolean }).__reducedMotion = on;
}

/**
 * The account tests sign in with. It exists only in test runs (TEST_ACCOUNT in
 * build/siteVault.ts); the real account comes from .env and is never in the tests.
 */
export const ACCOUNT = { username: 'test-user', password: 'test-pass-123', displayName: 'Test user' };

/** Every text on the site, per language: the public sign-in text plus the private page content. */
export const siteText = Object.fromEntries(
  (Object.keys(ui) as Lang[]).map((l) => [l, { ...ui[l], ...content[l] }]),
) as Record<Lang, Ui & Content>;

/** Save language/theme the way the site does, before rendering. */
export function setPrefs({ lang, theme }: { lang?: Lang; theme?: 'light' | 'dark' }) {
  if (lang) localStorage.setItem('lang', lang);
  if (theme) localStorage.setItem('theme', theme);
}

/** Save a signed-in key on this "device", as a successful sign-in would, so the site opens directly. */
export async function seedSession({ remember = false } = {}) {
  const key = await deriveKey(ACCOUNT.username, ACCOUNT.password, await getVault());
  await saveKey(key, remember);
}

/** Waits until the signed-in site (its header menu) is on screen. */
export const siteOpened = () => screen.findAllByRole('navigation', { name: 'Main' }, { timeout: 4000 });

/** Render something inside the app's language/theme and auth providers. */
export function renderWithProviders(ui: ReactNode) {
  const user = userEvent.setup();
  const result = render(
    <AppProvider>
      <AuthProvider>{ui}</AuthProvider>
    </AppProvider>,
  );
  return { user, ...result };
}

/** Fill in and submit the login form. Wait for the result (e.g. with siteOpened) afterwards. */
export async function signIn(
  user: ReturnType<typeof userEvent.setup>,
  { username, password }: { username: string; password: string } = ACCOUNT,
) {
  await user.type(await screen.findByLabelText('Username'), username);
  await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
}
