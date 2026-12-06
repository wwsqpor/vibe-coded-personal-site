import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { ui, type Lang, type Ui } from '@/i18n';
import { prefersReducedMotion, transition } from '@/lib/transition';

type Theme = 'light' | 'dark';

type AppState = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: Ui;
  theme: Theme;
  /** Pass the click position to grow the new theme out from that point. */
  toggleTheme: (origin?: { x: number; y: number }) => void;
};

const AppContext = createContext<AppState | null>(null);

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage unavailable */
  }
}

// Dark is the site's primary look; light is available from the toggle.
function getInitialTheme(): Theme {
  const stored = read('theme');
  return stored === 'light' || stored === 'dark' ? stored : 'dark';
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.style.colorScheme = theme;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const stored = read('lang');
    return stored === 'en' || stored === 'ru' || stored === 'kk' || stored === 'it' || stored === 'cs'
      ? stored
      : 'en';
  });
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    write('lang', lang);
    document.documentElement.lang = lang;
    // Page metadata follows the chosen language too.
    document.querySelector('meta[name="description"]')?.setAttribute('content', ui[lang].metaDescription);
  }, [lang]);

  useEffect(() => {
    write('theme', theme);
    applyTheme(theme);
  }, [theme]);

  const setLang = (l: Lang) => {
    if (l === lang) return;
    transition('lang', () => setLangState(l));
  };

  const toggleTheme = (origin?: { x: number; y: number }) => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    const vt = transition('theme', () => {
      applyTheme(next);
      setTheme(next);
    });

    if (vt) {
      const x = origin?.x ?? window.innerWidth - 40;
      const y = origin?.y ?? 32;
      const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      vt.ready.then(() => {
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
          { duration: 600, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' },
        );
      });
    } else if (!prefersReducedMotion()) {
      // No View Transitions: fade colours instead of snapping.
      const root = document.documentElement;
      root.classList.add('theme-fade');
      window.setTimeout(() => root.classList.remove('theme-fade'), 400);
    }
  };

  const value: AppState = {
    lang,
    setLang,
    t: ui[lang] as Ui,
    theme,
    toggleTheme,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
