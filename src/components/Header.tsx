import { useEffect, useState } from 'react';
import { LogOut, Menu, X } from 'lucide-react';
import { useApp } from '@/state/AppContext';
import { useSiteText } from '@/site/text';
import { useAuth } from '@/auth/AuthContext';
import { LanguageMenu, ThemeToggle } from '@/components/Controls';
import { Wordmark } from '@/components/ui';
import { disciplinesText } from '@/components/DisciplinesPage';
import { interestsText } from '@/components/InterestsPage';
import { activitiesText } from '@/components/ActivitiesPage';
import { plansText } from '@/components/PlansPage';
import { projectsText } from '@/components/ProjectsPage';

export type Page = 'about' | 'achievements' | 'disciplines' | 'interests' | 'activities' | 'projects' | 'plans';

type Props = {
  page: Page;
  onNavigate: (page: Page) => void;
};

export default function Header({ page, onNavigate }: Props) {
  const { lang } = useApp();
  const t = useSiteText();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems: { id: Page; label: string }[] = [
    { id: 'about', label: t.navAbout },
    { id: 'achievements', label: t.navAchievements },
    { id: 'disciplines', label: disciplinesText[lang].nav },
    { id: 'interests', label: interestsText[lang].nav },
    { id: 'activities', label: activitiesText[lang].nav },
    { id: 'projects', label: projectsText[lang].nav },
    { id: 'plans', label: plansText[lang].nav },
  ];

  const go = (id: Page) => {
    setMenuOpen(false);
    if (id !== page) onNavigate(id);
  };

  const initial = user?.displayName.charAt(0).toUpperCase() ?? '?';

  return (
    <header
      className={`sticky top-0 z-50 border-b backdrop-blur-xl transition-[background-color,border-color] duration-300 ${
        scrolled || menuOpen ? 'border-line bg-bg/85' : 'border-transparent bg-bg/40'
      }`}
    >
      <div className="mx-auto max-w-page px-5 sm:px-8 xl:max-w-[76rem]">
        <div className="flex h-16 items-center justify-between gap-4">
          <Wordmark onClick={() => go('about')} />

          <nav className="hidden items-center xl:flex" aria-label="Main">
            {navItems.map((item) => {
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => go(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative whitespace-nowrap rounded-full px-3.5 py-2 text-[15px] transition-colors duration-200 ${
                    active ? 'text-fg' : 'text-muted hover:text-fg'
                  }`}
                >
                  {active && <span aria-hidden className="vt-nav-pill absolute inset-0 rounded-full bg-fg/[0.08]" />}
                  <span className="relative">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1">
            <LanguageMenu />
            <ThemeToggle />

            {user && (
              <div className="ml-1 hidden items-center gap-1 border-l border-line pl-2 xl:flex">
                <span
                  title={`${t.authSignedInAs} ${user.displayName}`}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/15 font-serif text-sm font-semibold text-accent"
                >
                  {initial}
                </span>
                <button onClick={logout} aria-label={t.authLogout} title={t.authLogout} className="icon-btn hover:!text-danger">
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            )}

            <button
              onClick={() => setMenuOpen((o) => !o)}
              aria-label={t.toggleMenu}
              aria-expanded={menuOpen}
              className="icon-btn xl:hidden"
            >
              <span key={String(menuOpen)} className="pop-in">
                {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </span>
            </button>
          </div>
        </div>
      </div>

      {menuOpen && (
        <nav className="slide-down border-t border-line px-5 pb-4 pt-2 sm:px-8 xl:hidden" aria-label="Main">
          <ul className="mx-auto max-w-page">
            {navItems.map((item, i) => {
              const active = page === item.id;
              return (
                <li key={item.id} className="pop-in" style={{ animationDelay: `${i * 25}ms` }}>
                  <button
                    onClick={() => go(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left font-serif text-xl transition-colors ${
                      active ? 'text-fg' : 'text-muted hover:text-fg'
                    }`}
                  >
                    <span
                      aria-hidden
                      className={`h-1.5 w-1.5 rounded-full transition-colors ${active ? 'bg-accent' : 'bg-transparent'}`}
                    />
                    {item.label}
                  </button>
                </li>
              );
            })}
          </ul>
          {user && (
            <div className="mx-auto mt-3 flex max-w-page items-center justify-between border-t border-line pt-4">
              <span className="flex items-center gap-2.5 px-3 text-sm text-muted">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent/15 font-serif text-xs font-semibold text-accent">
                  {initial}
                </span>
                {user.displayName}
              </span>
              <button
                onClick={logout}
                className="flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium text-danger transition-colors hover:bg-danger/10"
              >
                <LogOut className="h-4 w-4" />
                {t.authLogout}
              </button>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}
