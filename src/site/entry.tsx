/**
 * The signed-in site. Everything imported from here (pages, their text, the
 * header and footer) forms the private bundle: `npm run build` encrypts it
 * with a key made from the site's username and password, and the browser can
 * only decrypt and run it after a correct sign-in. See build/siteVault.ts.
 */
import { useEffect, useRef, useState } from 'react';
import Header, { type Page } from '@/components/Header';
import Footer from '@/components/Footer';
import AboutPage, { AchievementsPage } from '@/components/Pages';
import DisciplinesPage from '@/components/DisciplinesPage';
import InterestsPage from '@/components/InterestsPage';
import ActivitiesPage from '@/components/ActivitiesPage';
import PlansPage from '@/components/PlansPage';
import ProjectsPage from '@/components/ProjectsPage';
import { transition } from '@/lib/transition';
import { useApp } from '@/state/AppContext';
import { useSiteText } from '@/site/text';
import { disciplinesText } from '@/components/DisciplinesPage';
import { interestsText } from '@/components/InterestsPage';
import { activitiesText } from '@/components/ActivitiesPage';
import { projectsText } from '@/components/ProjectsPage';
import { plansText } from '@/components/PlansPage';

const DARK_PAGES: Page[] = ['achievements', 'activities'];

export default function Site() {
  const [page, setPage] = useState<Page>('about');
  const { lang } = useApp();
  const t = useSiteText();
  const firstRender = useRef(true);

  // A meaningful browser-tab title for every page, in the chosen language.
  const titles: Record<Page, string> = {
    about: t.navAbout,
    achievements: t.achievementsTitle,
    disciplines: disciplinesText[lang].title,
    interests: interestsText[lang].title,
    activities: activitiesText[lang].title,
    projects: projectsText[lang].title,
    plans: plansText[lang].title,
  };
  const title = `${titles[page]} — Dmitriy`;
  useEffect(() => {
    document.title = title;
  }, [title]);

  // After moving to another page, put focus on its heading so keyboard and
  // screen-reader users start reading the new page (not on the first load).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const heading = document.querySelector<HTMLElement>('main h1');
    if (!heading) return;
    heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
  }, [page]);

  const navigate = (next: Page) =>
    transition('page', () => {
      setPage(next);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    });

  return (
    // Achievements (galaxy) and Activities (logic rain) have dark animated
    // backdrops, so those pages always use the dark palette. overflow-x-clip stops
    // decorations (cloud edges, glows) from making the page scroll sideways.
    <div className={`relative z-[1] flex min-h-screen flex-col overflow-x-clip ${DARK_PAGES.includes(page) ? 'dark' : ''}`}>
      <Header page={page} onNavigate={navigate} />
      <main key={page} className="vt-main page-enter flex-1">
        {page === 'about' && <AboutPage onSeeAchievements={() => navigate('achievements')} />}
        {page === 'achievements' && <AchievementsPage />}
        {page === 'disciplines' && <DisciplinesPage />}
        {page === 'interests' && <InterestsPage />}
        {page === 'activities' && <ActivitiesPage />}
        {page === 'projects' && <ProjectsPage />}
        {page === 'plans' && <PlansPage />}
      </main>
      <Footer />
    </div>
  );
}
