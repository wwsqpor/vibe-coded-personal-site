import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { LOCKOUT_SECONDS, MAX_ATTEMPTS } from '@/auth/config';
import { loadKey } from '@/auth/keyStore';
import { ACCOUNT, setPrefs, signIn } from '@/test/utils';

/** Renders the app and waits for the sign-in form (the app first checks for a saved sign-in). */
const setup = async () => {
  const user = userEvent.setup();
  render(<App />);
  await screen.findByRole('heading', { level: 1 }); // the sign-in form, in whatever language
  return user;
};
const username = () => screen.getByLabelText('Username') as HTMLInputElement;
const password = () => screen.getByLabelText('Password') as HTMLInputElement;
const submit = () => screen.getByRole('button', { name: 'Sign in' });
const siteIsOpen = () => screen.findByRole('heading', { level: 1, name: 'Dmitriy' });

describe('login page', () => {
  it('shows the sign-in form and explains there is no sign-up', async () => {
    await setup();
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(username()).toHaveFocus();
    expect(password()).toHaveAttribute('type', 'password');
    expect(screen.getByRole('checkbox', { name: 'Remember me' })).toBeChecked();
    expect(screen.getByText(/Sign-up is not available/)).toBeInTheDocument();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('opens the site after a correct sign-in', async () => {
    const user = await setup();
    await signIn(user);
    expect(await siteIsOpen()).toBeInTheDocument();
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument();
  });

  it('submits with the Enter key', async () => {
    const user = await setup();
    await user.type(username(), ACCOUNT.username);
    await user.type(password(), `${ACCOUNT.password}{Enter}`);
    expect(await siteIsOpen()).toBeInTheDocument();
  });

  it('accepts the username in capitals with spaces around it', async () => {
    const user = await setup();
    await signIn(user, { username: '  TEST-USER  ', password: ACCOUNT.password });
    expect(await siteIsOpen()).toBeInTheDocument();
  });

  it('remembers the session in this tab only when "Remember me" is unticked', async () => {
    const user = await setup();
    await user.click(screen.getByRole('checkbox', { name: 'Remember me' }));
    await signIn(user);
    await siteIsOpen();
    expect(sessionStorage.getItem('auth-tab')).not.toBeNull(); // the key is tied to this tab
    expect(await loadKey()).not.toBeNull();
    sessionStorage.clear(); // as in a new tab
    expect(await loadKey()).toBeNull();
  });

  describe('mistakes', () => {
    it('asks for both fields when the form is empty', async () => {
      const user = await setup();
      await user.click(submit());
      expect(screen.getByRole('alert')).toHaveTextContent('Please enter both your username and password.');
      expect(username()).toHaveFocus();
      expect(username()).toHaveAttribute('aria-invalid', 'true');
    });

    it('moves to the password field when only the username is filled in', async () => {
      const user = await setup();
      await user.type(username(), 'test-user');
      await user.click(submit());
      expect(screen.getByRole('alert')).toHaveTextContent('Please enter both');
      expect(password()).toHaveFocus();
    });

    it('treats a username of only spaces as empty', async () => {
      const user = await setup();
      await user.type(username(), '   ');
      await user.type(password(), 'x');
      await user.click(submit());
      expect(screen.getByRole('alert')).toHaveTextContent('Please enter both');
    });

    it('rejects a wrong password, clears it and keeps the username', async () => {
      const user = await setup();
      await signIn(user, { username: 'test-user', password: 'wrong' });
      expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect username or password.');
      expect(password().value).toBe('');
      expect(username().value).toBe('test-user');
      expect(password()).toHaveFocus();
    });

    it('does not reveal whether the username exists', async () => {
      const user = await setup();
      await signIn(user, { username: 'nobody', password: 'wrong' });
      expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect username or password.');
    });

    it('hides the error as soon as the visitor types again', async () => {
      const user = await setup();
      await user.click(submit());
      expect(screen.getByRole('alert')).toBeInTheDocument();
      await user.type(username(), 'd');
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('disables the form while the password is being checked', async () => {
      const user = await setup();
      await signIn(user, { username: 'test-user', password: 'wrong' });
      expect(submit()).toBeDisabled();
      expect(username()).toBeDisabled();
      expect(await screen.findByRole('alert')).toBeInTheDocument();
      expect(submit()).toBeEnabled();
    });
  });

  describe('too many attempts', () => {
    const fail = async (user: ReturnType<typeof userEvent.setup>) => {
      await user.clear(username());
      await user.type(username(), 'test-user');
      await user.type(password(), 'wrong');
      await user.click(submit());
      await act(() => vi.advanceTimersByTimeAsync(500));
      // Wait for the answer: the form is enabled again, or locked after the last attempt.
      await waitFor(() => {
        if (!screen.queryByText(/Too many failed attempts/)) expect(submit()).toBeEnabled();
      });
    };

    it(`locks the form for ${LOCKOUT_SECONDS} s after ${MAX_ATTEMPTS} wrong passwords, then unlocks it`, async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(<App />);
      await screen.findByLabelText('Username');
      for (let i = 0; i < MAX_ATTEMPTS; i++) await fail(user);

      expect(screen.getByRole('alert')).toHaveTextContent(`Try again in ${LOCKOUT_SECONDS} s.`);
      expect(username()).toBeDisabled();
      expect(password()).toBeDisabled();
      expect(submit()).toBeDisabled();

      await act(() => vi.advanceTimersByTimeAsync(10_000));
      expect(screen.getByRole('alert')).toHaveTextContent(`Try again in ${LOCKOUT_SECONDS - 10} s.`);

      await act(() => vi.advanceTimersByTimeAsync((LOCKOUT_SECONDS - 10) * 1000 + 1000));
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(username()).toBeEnabled();

      // And a correct password works again afterwards.
      await user.clear(username());
      await signIn(user);
      await act(() => vi.advanceTimersByTimeAsync(500));
      expect(await siteIsOpen()).toBeInTheDocument();
      expect(localStorage.getItem('auth-lockout')).toBeNull(); // the count starts over
    });

    it('keeps the lock when the page is reloaded', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const view = render(<App />);
      await screen.findByLabelText('Username');
      for (let i = 0; i < MAX_ATTEMPTS; i++) await fail(user);
      view.unmount();
      render(<App />);
      expect(await screen.findByRole('alert')).toHaveTextContent('Too many failed attempts.');
      expect(username()).toBeDisabled();
    });

    it('keeps counting wrong passwords across a reload', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const view = render(<App />);
      await screen.findByLabelText('Username');
      for (let i = 0; i < MAX_ATTEMPTS - 1; i++) await fail(user);
      view.unmount();
      render(<App />);
      await screen.findByLabelText('Username');
      await fail(user);
      expect(screen.getByRole('alert')).toHaveTextContent('Too many failed attempts.');
    });

    it(`does not lock after ${MAX_ATTEMPTS - 1} wrong passwords`, async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(<App />);
      await screen.findByLabelText('Username');
      for (let i = 0; i < MAX_ATTEMPTS - 1; i++) await fail(user);
      expect(screen.getByRole('alert')).toHaveTextContent('Incorrect username or password.');
      expect(submit()).toBeEnabled();
    });
  });

  describe('title and privacy', () => {
    it('names the browser tab and shows the privacy notice before signing in', async () => {
      await setup();
      expect(document.title).toBe('Sign in — Dmitriy');
      expect(screen.getByText(/this site uses no cookies or analytics/)).toBeInTheDocument();
    });

    it('translates them with the language', async () => {
      setPrefs({ lang: 'ru' });
      await setup();
      expect(document.title).toBe('Войти — Dmitriy');
      expect(screen.getByText(/сайт не использует файлы cookie/)).toBeInTheDocument();
    });
  });

  describe('controls', () => {
    it('shows and hides the password', async () => {
      const user = await setup();
      await user.type(password(), 'secret');
      await user.click(screen.getByRole('button', { name: 'Show password' }));
      expect(password()).toHaveAttribute('type', 'text');
      await user.click(screen.getByRole('button', { name: 'Hide password' }));
      expect(password()).toHaveAttribute('type', 'password');
      expect(password().value).toBe('secret');
    });

    it('switches language before signing in', async () => {
      const user = await setup();
      await user.click(screen.getByRole('button', { name: 'Change language' }));
      await user.click(within(screen.getByRole('listbox')).getByRole('option', { name: 'Русский' }));
      expect(screen.getByRole('button', { name: 'Войти' })).toBeInTheDocument();
      expect(screen.getByLabelText('Пароль')).toBeInTheDocument();
    });

    it('opens in the saved language', async () => {
      setPrefs({ lang: 'kk' });
      await setup();
      expect(screen.getByRole('button', { name: 'Кіру' })).toBeInTheDocument();
    });

    it('switches the theme before signing in', async () => {
      const user = await setup();
      expect(document.documentElement).toHaveClass('dark');
      await user.click(screen.getByRole('button', { name: 'Toggle theme' }));
      expect(document.documentElement).not.toHaveClass('dark');
    });
  });
});
