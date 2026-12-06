import { useEffect, useRef, useState } from 'react';
import { Check, Globe, Moon, Sun } from 'lucide-react';
import { useApp } from '@/state/AppContext';
import { languages } from '@/i18n';

export function LanguageMenu() {
  const { lang, setLang, t } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close on outside click or Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={t.changeLanguage}
        title={t.changeLanguage}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-muted transition-colors hover:bg-fg/[0.06] hover:text-fg"
      >
        <Globe className="h-4 w-4" />
        <span className="uppercase tracking-wide">{lang}</span>
      </button>
      {open && (
        <ul
          role="listbox"
          className="pop-in absolute right-0 z-30 mt-2 w-44 origin-top-right overflow-hidden rounded-2xl border border-line bg-surface p-1.5 shadow-2xl shadow-black/20"
        >
          {languages.map((l) => {
            const active = lang === l.code;
            return (
              <li key={l.code}>
                <button
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    setOpen(false);
                    setLang(l.code);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                    active ? 'bg-accent/[0.12] text-fg' : 'text-muted hover:bg-fg/[0.05] hover:text-fg'
                  }`}
                >
                  {l.label}
                  {active && <Check className="h-4 w-4 text-accent" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function ThemeToggle() {
  const { theme, toggleTheme, t } = useApp();
  return (
    <button
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        toggleTheme({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
      }}
      aria-label={t.toggleTheme}
      title={t.toggleTheme}
      className="icon-btn"
    >
      <span key={theme} className="pop-in">
        {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </span>
    </button>
  );
}
