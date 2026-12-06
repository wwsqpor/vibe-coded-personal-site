import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AlertCircle, Eye, EyeOff, KeyRound, Loader2, Lock, LogIn, ShieldCheck, User } from 'lucide-react';
import { useApp } from '@/state/AppContext';
import { useAuth } from '@/auth/AuthContext';
import { LOCKOUT_SECONDS, MAX_ATTEMPTS } from '@/auth/config';
import { LanguageMenu, ThemeToggle } from '@/components/Controls';
import { Wordmark } from '@/components/ui';

type ErrorKind = 'required' | 'invalid' | 'unavailable' | null;

/** Every answer takes at least this long, so a quick "no" and a slow "yes" look the same. */
const MIN_RESPONSE_MS = 400;
const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

/** Failed attempts and lockout survive a reload, so reloading doesn't reset the count. */
const LOCKOUT_KEY = 'auth-lockout';
type Lockout = { failed: number; until: number | null };

function readLockout(): Lockout {
  try {
    const raw = JSON.parse(localStorage.getItem(LOCKOUT_KEY) ?? 'null') as Partial<Lockout> | null;
    const failed = Number(raw?.failed) || 0;
    const until = typeof raw?.until === 'number' && raw.until > Date.now() ? raw.until : null;
    return { failed: raw?.until && !until ? 0 : failed, until };
  } catch {
    return { failed: 0, until: null };
  }
}

function writeLockout(lockout: Lockout | null) {
  try {
    if (lockout) localStorage.setItem(LOCKOUT_KEY, JSON.stringify(lockout));
    else localStorage.removeItem(LOCKOUT_KEY);
  } catch {
    /* storage blocked: the count only lasts for this page */
  }
}

export default function LoginPage() {
  const { t } = useApp();
  const { login } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ErrorKind>(null);
  const [failedAttempts, setFailedAttempts] = useState(() => readLockout().failed);
  const [lockedUntil, setLockedUntil] = useState<number | null>(() => readLockout().until);
  const [now, setNow] = useState(Date.now());

  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const shake = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    formRef.current?.animate(
      [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-8px)' },
        { transform: 'translateX(7px)' },
        { transform: 'translateX(-5px)' },
        { transform: 'translateX(3px)' },
        { transform: 'translateX(0)' },
      ],
      { duration: 420, easing: 'ease-in-out' },
    );
  };

  useEffect(() => {
    usernameRef.current?.focus();
  }, []);

  useEffect(() => {
    document.title = `${t.authSignIn} — Dmitriy`;
  }, [t.authSignIn]);

  // After a wrong password, put the cursor back in the password field — once
  // the field is enabled again (focusing a disabled field does nothing).
  useEffect(() => {
    if (error === 'invalid' && !submitting) passwordRef.current?.focus();
  }, [error, submitting, failedAttempts]);

  // Tick once a second while locked out so the countdown updates.
  useEffect(() => {
    if (!lockedUntil) return;
    const id = window.setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= lockedUntil) {
        writeLockout(null);
        setLockedUntil(null);
        setFailedAttempts(0);
        setError(null);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [lockedUntil]);

  const locked = lockedUntil !== null && now < lockedUntil;
  const secondsLeft = locked ? Math.ceil((lockedUntil - now) / 1000) : 0;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (locked || submitting) return;

    if (!username.trim() || !password) {
      setError('required');
      shake();
      (username.trim() ? passwordRef : usernameRef).current?.focus();
      return;
    }

    setSubmitting(true);
    setError(null);

    const [result] = await Promise.all([login(username, password, remember), wait(MIN_RESPONSE_MS)]);
    if (result === 'ok') {
      writeLockout(null);
      return; // AuthProvider re-renders into the site.
    }

    setSubmitting(false);
    shake();

    if (result === 'unavailable') {
      setError('unavailable'); // not the visitor's fault: don't count it as a failed attempt
      return;
    }

    const attempts = failedAttempts + 1;
    const until = attempts >= MAX_ATTEMPTS ? Date.now() + LOCKOUT_SECONDS * 1000 : null;
    writeLockout({ failed: attempts, until });
    setFailedAttempts(attempts);
    setError('invalid');
    setPassword('');
    if (until) {
      setNow(Date.now());
      setLockedUntil(until);
    }
  };

  const errorText = locked
    ? t.authLocked.replace('{s}', String(secondsLeft))
    : error === 'required'
      ? t.authRequired
      : error === 'invalid'
        ? t.authInvalid
        : error === 'unavailable'
          ? t.authUnavailable
          : null;

  const inputClass = (invalid: boolean) =>
    `block w-full rounded-xl border bg-bg/70 py-3 pl-11 text-[15px] text-fg placeholder-muted outline-none transition-[border-color,box-shadow] duration-200 focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60 ${
      invalid
        ? 'border-danger/60 focus:border-danger focus:ring-danger/15'
        : 'border-line hover:border-fg/25 focus:border-accent focus:ring-accent/15'
    }`;

  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-hidden">
      <div
        aria-hidden
        className="graph-paper absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_60%_65%_at_50%_45%,black_20%,transparent_75%)]"
      />

      <header>
        <div className="page flex h-16 items-center justify-between">
          <Wordmark />
          <div className="flex items-center gap-1">
            <LanguageMenu />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-12">
        <div className="w-full max-w-[26rem]">
          <div className="mb-9 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-dashed border-brass/60 text-brass">
              <Lock className="h-5 w-5" />
            </span>
            <h1 className="mt-6 text-[2.6rem] font-medium leading-tight tracking-[-0.02em]">{t.authTitle}</h1>
            <p className="mx-auto mt-3 max-w-sm leading-relaxed text-muted">{t.authSubtitle}</p>
          </div>

          <form
            ref={formRef}
            onSubmit={onSubmit}
            noValidate
            className="rounded-[1.75rem] border border-line bg-surface/80 p-6 shadow-2xl shadow-black/20 backdrop-blur-md sm:p-8"
          >
            {errorText && (
              <div
                role="alert"
                className={`pop-in mb-6 flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-sm ${
                  locked ? 'bg-brass/10 text-fg dark:text-brass' : 'bg-danger/10 text-danger'
                }`}
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorText}</span>
              </div>
            )}

            <div className="space-y-5">
              <div>
                <label htmlFor="username" className="mb-2 block text-sm text-muted">
                  {t.authUsername}
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    ref={usernameRef}
                    id="username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    value={username}
                    disabled={locked || submitting}
                    aria-invalid={error !== null}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (error) setError(null);
                    }}
                    className={`${inputClass(error !== null)} pr-4`}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="mb-2 block text-sm text-muted">
                  {t.authPassword}
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    ref={passwordRef}
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    disabled={locked || submitting}
                    aria-invalid={error !== null}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    className={`${inputClass(error !== null)} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? t.authHidePassword : t.authShowPassword}
                    title={showPassword ? t.authHidePassword : t.authShowPassword}
                    className="icon-btn absolute right-1.5 top-1/2 -translate-y-1/2"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <label className="flex cursor-pointer select-none items-center gap-2.5 text-sm text-muted">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 cursor-pointer rounded accent-[rgb(var(--accent))]"
                />
                {t.authRemember}
              </label>

              <button type="submit" disabled={locked || submitting} className="btn-primary w-full py-3">
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
                {t.authSignIn}
              </button>
            </div>
          </form>

          <p className="mx-auto mt-7 max-w-sm text-balance text-center text-sm leading-relaxed text-muted">
            <ShieldCheck className="-mt-0.5 mr-1.5 inline h-4 w-4 align-middle text-accent" />
            {t.authNoSignup}
          </p>
        </div>
      </main>

      <footer className="px-5 py-6 text-center text-xs leading-relaxed text-muted">
        <p>© {new Date().getFullYear()} Dmitriy. {t.rights}</p>
        <p className="mx-auto mt-2 max-w-xl">{t.privacy}</p>
      </footer>
    </div>
  );
}
