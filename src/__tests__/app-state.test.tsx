import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppProvider, useApp } from '@/state/AppContext';
import { ui } from '@/i18n';
import { transition } from '@/lib/transition';
import { setPrefs, setReducedMotion } from '@/test/utils';

let app: ReturnType<typeof useApp>;
function Capture() {
  app = useApp();
  return <p data-testid="out">{`${app.lang}|${app.theme}|${app.t.authSignIn}`}</p>;
}
const mount = () => render(<AppProvider><Capture /></AppProvider>);
const out = () => screen.getByTestId('out').textContent;

describe('language', () => {
  it('defaults to English', () => {
    mount();
    expect(out()).toBe('en|dark|Sign in');
    expect(document.documentElement.lang).toBe('en');
  });

  it.each([
    ['ru', 'Войти'],
    ['kk', 'Кіру'],
    ['it', 'Accedi'],
    ['cs', 'Přihlásit se'],
  ] as const)('restores the saved language %s', (lang, about) => {
    setPrefs({ lang });
    mount();
    expect(app.lang).toBe(lang);
    expect(app.t.authSignIn).toBe(about);
  });

  it.each(['de', '', 'EN', 'null'])('falls back to English for an unknown saved value "%s"', (bad) => {
    localStorage.setItem('lang', bad);
    mount();
    expect(app.lang).toBe('en');
  });

  it('switches language, saves it and updates <html lang>', () => {
    mount();
    act(() => app.setLang('kk'));
    expect(app.t.authSignIn).toBe('Кіру');
    expect(localStorage.getItem('lang')).toBe('kk');
    expect(document.documentElement.lang).toBe('kk');
  });

  it('translates the page description with the language', () => {
    const meta = document.createElement('meta');
    meta.name = 'description';
    document.head.appendChild(meta);
    mount();
    expect(meta.getAttribute('content')).toBe(ui.en.metaDescription);
    for (const lang of ['ru', 'kk'] as const) {
      act(() => app.setLang(lang));
      expect(meta.getAttribute('content')).toBe(ui[lang].metaDescription);
    }
    meta.remove();
  });

  it('does nothing when choosing the current language', () => {
    const spy = vi.fn();
    (document as unknown as { startViewTransition: unknown }).startViewTransition = spy;
    setReducedMotion(false);
    mount();
    act(() => app.setLang('en'));
    expect(spy).not.toHaveBeenCalled();
    delete (document as unknown as { startViewTransition?: unknown }).startViewTransition;
  });
});

describe('theme', () => {
  it('is dark by default', () => {
    mount();
    expect(app.theme).toBe('dark');
    expect(document.documentElement).toHaveClass('dark');
  });

  it('restores a saved light theme', () => {
    setPrefs({ theme: 'light' });
    mount();
    expect(app.theme).toBe('light');
    expect(document.documentElement).not.toHaveClass('dark');
  });

  it('ignores an unknown saved theme', () => {
    localStorage.setItem('theme', 'purple');
    mount();
    expect(app.theme).toBe('dark');
  });

  it('toggles back and forth and saves the choice', () => {
    mount();
    act(() => app.toggleTheme());
    expect(app.theme).toBe('light');
    expect(localStorage.getItem('theme')).toBe('light');
    expect(document.documentElement).not.toHaveClass('dark');
    act(() => app.toggleTheme({ x: 10, y: 10 }));
    expect(app.theme).toBe('dark');
    expect(document.documentElement).toHaveClass('dark');
  });

  it('fades colours briefly when animated theme switching is unavailable', () => {
    vi.useFakeTimers();
    setReducedMotion(false);
    mount();
    act(() => app.toggleTheme());
    expect(document.documentElement).toHaveClass('theme-fade');
    act(() => vi.advanceTimersByTime(500));
    expect(document.documentElement).not.toHaveClass('theme-fade');
  });
});

describe('edge cases', () => {
  it('keeps working when browser storage is blocked', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(() => mount()).not.toThrow();
    act(() => app.setLang('cs'));
    act(() => app.toggleTheme());
    expect(out()).toBe('cs|light|Přihlásit se');
  });

  it('explains the mistake when useApp is used outside the provider', () => {
    // The thrown error is expected here: keep it out of the test output.
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const quiet = (e: ErrorEvent) => e.preventDefault();
    window.addEventListener('error', quiet);
    expect(() => render(<Capture />)).toThrow(/AppProvider/);
    window.removeEventListener('error', quiet);
  });
});

describe('transition helper', () => {
  // A loose type: the real browser definition is stricter than this stand-in needs.
  const doc = document as unknown as { startViewTransition?: unknown };

  it('just runs the update when the browser has no View Transitions', () => {
    const update = vi.fn();
    expect(transition('page', update)).toBeNull();
    expect(update).toHaveBeenCalledOnce();
  });

  it('runs the update inside a View Transition and tags the page while it runs', async () => {
    setReducedMotion(false);
    let finish!: () => void;
    const finished = new Promise<void>((r) => (finish = r));
    doc.startViewTransition = (cb: () => void) => {
      cb();
      return { ready: Promise.resolve(), finished };
    };
    const update = vi.fn();
    expect(transition('page', update)).not.toBeNull();
    expect(update).toHaveBeenCalledOnce();
    expect(document.documentElement.dataset.vt).toBe('page');
    finish();
    await finished;
    await Promise.resolve();
    expect(document.documentElement.dataset.vt).toBeUndefined();
    delete doc.startViewTransition;
  });

  it('skips the animation for visitors who prefer reduced motion', () => {
    const start = vi.fn();
    doc.startViewTransition = start;
    const update = vi.fn();
    expect(transition('theme', update)).toBeNull();
    expect(start).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledOnce();
    delete doc.startViewTransition;
  });
});
