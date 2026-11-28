import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { ACCOUNT, signIn } from '@/test/utils';

// The encrypted site can't be downloaded (offline, or vault.json missing from the upload).
vi.mock('@/auth/vault', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/auth/vault')>()),
  getVault: () => Promise.reject(new Error('offline')),
}));

describe('when the site cannot be loaded', () => {
  it('says so instead of blaming the password, and does not count it as a failed attempt', async () => {
    const user = userEvent.setup();
    render(<App />);
    await signIn(user);
    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't open the site. Check your connection and try again.");
    expect(screen.getByLabelText('Password')).toHaveValue(ACCOUNT.password);
    expect(localStorage.getItem('auth-lockout')).toBeNull();
  });
});
