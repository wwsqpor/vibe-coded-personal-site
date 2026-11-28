import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '@/App';
import type { Lang } from '@/i18n';
import AboutPage, { AchievementsPage } from '@/components/Pages';
import DisciplinesPage, { disciplinesText } from '@/components/DisciplinesPage';
import InterestsPage, { interestsText } from '@/components/InterestsPage';
import ActivitiesPage, { activitiesText } from '@/components/ActivitiesPage';
import PlansPage, { plansText } from '@/components/PlansPage';
import ProjectsPage, { projectsText } from '@/components/ProjectsPage';
import { renderWithProviders, seedSession, setPrefs, setReducedMotion, siteOpened, siteText as ui } from '@/test/utils';

const open = (page: JSX.Element, lang?: Lang) => {
  if (lang) setPrefs({ lang });
  return renderWithProviders(page);
};

/* ── About ─────────────────────────────────────────────────────────────────── */
describe('About page', () => {
  it('shows the name, the tagline, four facts and every goal', () => {
    open(<AboutPage onSeeAchievements={() => {}} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveAccessibleName('Dmitriy');
    expect(screen.getByText(ui.en.heroTagline)).toBeInTheDocument();
    for (const label of [ui.en.factLocationLabel, ui.en.factJobLabel, ui.en.factSchoolLabel, ui.en.factUniversityLabel]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
    for (const g of ui.en.goals) expect(screen.getByRole('heading', { name: g.title })).toBeInTheDocument();
  });

  it('calls back when "See my achievements" is pressed', async () => {
    const go = vi.fn();
    const { user } = open(<AboutPage onSeeAchievements={go} />);
    await user.click(screen.getByRole('button', { name: ui.en.heroCta }));
    expect(go).toHaveBeenCalledOnce();
  });

  it('shows the Russian name in Russian', () => {
    open(<AboutPage onSeeAchievements={() => {}} />, 'ru');
    expect(screen.getByRole('heading', { level: 1 })).toHaveAccessibleName('Дмитрий');
  });

  it('shows an icon instead when the photo cannot load', () => {
    open(<AboutPage onSeeAchievements={() => {}} />);
    fireEvent.error(screen.getByRole('img', { name: 'Dmitriy' }));
    expect(screen.queryByRole('img', { name: 'Dmitriy' })).not.toBeInTheDocument();
  });

  describe('falling name', () => {
    const letters = () => document.querySelectorAll('h1 [aria-hidden]');
    const falling = () => document.querySelectorAll('h1 .letter-fall');

    it('splits the name into letters that screen readers skip (the heading keeps the full name)', () => {
      open(<AboutPage onSeeAchievements={() => {}} />);
      expect(Array.from(letters(), (l) => l.textContent).join('')).toBe('Dmitriy');
    });

    it('drops the letters in when the page opens, then stops', () => {
      vi.useFakeTimers();
      setReducedMotion(false);
      open(<AboutPage onSeeAchievements={() => {}} />);
      expect(falling()).toHaveLength(7);
      act(() => vi.advanceTimersByTime(3000));
      expect(falling()).toHaveLength(0);
    });

    it('does not replay when the language changes', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      setReducedMotion(false);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      await seedSession();
      render(<App />);
      await siteOpened();
      act(() => vi.advanceTimersByTime(3000));
      await user.click(screen.getByRole('button', { name: 'Change language' }));
      await user.click(screen.getByRole('option', { name: 'Қазақша' }));
      expect(screen.getByRole('heading', { level: 1 })).toHaveAccessibleName('Дмитрий');
      expect(falling()).toHaveLength(0);
    });

    it('replays when the visitor comes back to the page', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      setReducedMotion(false);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      await seedSession();
      render(<App />);
      await siteOpened();
      act(() => vi.advanceTimersByTime(3000));
      const nav = () => screen.getAllByRole('navigation', { name: 'Main' })[0];
      await user.click(within(nav()).getByRole('button', { name: disciplinesText.en.nav }));
      await user.click(within(nav()).getByRole('button', { name: ui.en.navAbout }));
      expect(falling()).toHaveLength(7);
    });

    it('stays still for visitors who prefer reduced motion', () => {
      open(<AboutPage onSeeAchievements={() => {}} />);
      expect(falling()).toHaveLength(0);
    });
  });

  it('draws the growth curve with its dots', () => {
    open(<AboutPage onSeeAchievements={() => {}} />);
    expect(document.querySelector('.plot-line')).toHaveAttribute('d', expect.stringMatching(/^M0\.0 /));
    expect(document.querySelectorAll('.plot-point').length).toBeGreaterThanOrEqual(3);
  });
});

/* ── Achievements ──────────────────────────────────────────────────────────── */
describe('Achievements page', () => {
  it('shows every achievement with its tag and text', () => {
    open(<AchievementsPage />);
    for (const a of ui.en.achievements) {
      expect(screen.getByRole('heading', { name: a.title })).toBeInTheDocument();
      expect(screen.getByText(a.tag)).toBeInTheDocument();
      expect(screen.getByText(a.text)).toBeInTheDocument();
    }
  });

  it('puts the galaxy behind the page and bursts stars when motion is allowed', () => {
    setReducedMotion(false);
    open(<AchievementsPage />);
    expect(document.querySelectorAll('canvas')).toHaveLength(2); // galaxy + star burst
  });

  it('skips the star burst for reduced motion (the galaxy stays)', () => {
    open(<AchievementsPage />);
    expect(document.querySelectorAll('canvas')).toHaveLength(1);
  });

  it('explains the clouds can be dragged and hides "Put them back" until one is moved', () => {
    open(<AchievementsPage />);
    expect(screen.getByText(/Drag the clouds/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Put them back' })).not.toBeInTheDocument();
  });

  it('removes the galaxy when leaving the page', async () => {
    await seedSession();
    const user = userEvent.setup();
    render(<App />);
    await siteOpened();
    const nav = () => screen.getAllByRole('navigation', { name: 'Main' })[0];
    await user.click(within(nav()).getByRole('button', { name: ui.en.navAchievements }));
    expect(document.querySelector('canvas')).toBeInTheDocument();
    await user.click(within(nav()).getByRole('button', { name: plansText.en.nav }));
    expect(document.querySelector('canvas')).not.toBeInTheDocument();
  });
});

/* ── Disciplines ───────────────────────────────────────────────────────────── */
describe('Disciplines page', () => {
  const subjects = () => screen.getAllByRole('button').filter((b) => b.classList.contains('spiral-item'));
  const info = () => document.querySelector('[aria-live="polite"]') as HTMLElement;

  it('puts all 17 subjects on the spiral and in the screen-reader list', () => {
    open(<DisciplinesPage />);
    expect(subjects()).toHaveLength(17);
    expect(screen.getByText(`Discrete Mathematics — ${disciplinesText.en.passed}`, { selector: 'li' })).toBeInTheDocument();
    expect(document.querySelectorAll('.sr-only li')).toHaveLength(17);
  });

  it('shows filter tabs whose counts add up to all subjects', () => {
    open(<DisciplinesPage />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(5);
    const counts = tabs.map((t) => Number(t.textContent!.match(/(\d+)$/)![1]));
    expect(counts[0]).toBe(17);
    expect(counts.slice(1).reduce((a, b) => a + b, 0)).toBe(17);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
  });

  it('selects a filter tab', async () => {
    const { user } = open(<DisciplinesPage />);
    await user.click(screen.getByRole('tab', { name: /Mathematics & Theory/ }));
    expect(screen.getByRole('tab', { name: /Mathematics & Theory/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: /All/ })).toHaveAttribute('aria-selected', 'false');
  });

  it('shows a hint first, then the subject’s area when pointing at it', async () => {
    const { user } = open(<DisciplinesPage />);
    expect(info()).toHaveTextContent(disciplinesText.en.hint);
    await user.hover(screen.getByRole('button', { name: 'Operating Systems' }));
    expect(info()).toHaveTextContent('Systems & Infrastructure');
    expect(info()).toHaveTextContent('Operating Systems');
    expect(info()).toHaveTextContent(disciplinesText.en.passed);
  });

  it('shows the area when a subject is tapped on a touch screen', () => {
    open(<DisciplinesPage />);
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Discrete Mathematics' }), { pointerType: 'touch' });
    expect(info()).toHaveTextContent('Mathematics & Theory');
  });

  it('shows the area when a subject gets keyboard focus', () => {
    open(<DisciplinesPage />);
    act(() => screen.getByRole('button', { name: 'Computer Networks' }).focus());
    expect(info()).toHaveTextContent('Systems & Infrastructure');
  });

  it('lists the subjects in Kazakh', () => {
    open(<DisciplinesPage />, 'kk');
    expect(screen.getByRole('button', { name: 'Дискретті математика' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Барлығы/ })).toBeInTheDocument();
  });
});

/* ── Interests ─────────────────────────────────────────────────────────────── */
describe('Interests page', () => {
  const chemistry = () => screen.getByRole('button', { name: interestsText.en.playChemistry });
  const physics = () => screen.getByRole('button', { name: interestsText.en.playPhysics });
  const skip = () => screen.queryByRole('button', { name: interestsText.en.skip });

  it('shows the two loves and the two things to learn', () => {
    open(<InterestsPage />);
    for (const name of ['Mathematics', 'Reading books', 'Physics', 'Chemistry']) {
      expect(screen.getByRole('heading', { name })).toBeInTheDocument();
    }
  });

  it('does not play any animation on its own', () => {
    setReducedMotion(false);
    open(<InterestsPage />);
    expect(skip()).not.toBeInTheDocument();
    expect(document.querySelector('canvas')).not.toBeInTheDocument();
  });

  it.each([
    ['chemistry', chemistry],
    ['physics', physics],
  ])('plays the %s animation from its icon and can be skipped', async (_name, button) => {
    const { user } = open(<InterestsPage />);
    await user.click(button());
    expect(skip()).toBeInTheDocument();
    expect(chemistry()).toBeDisabled();
    expect(physics()).toBeDisabled();
    await user.click(skip()!);
    await waitFor(() => expect(skip()).not.toBeInTheDocument());
    expect(chemistry()).toBeEnabled();
    expect(physics()).toBeEnabled();
  });

  it('skips the animation with any key', async () => {
    const { user } = open(<InterestsPage />);
    await user.click(physics());
    await user.keyboard('a');
    await waitFor(() => expect(skip()).not.toBeInTheDocument());
  });

  it('can play the same animation again after it ends', async () => {
    const { user } = open(<InterestsPage />);
    await user.click(chemistry());
    await user.keyboard('{Escape}');
    await waitFor(() => expect(skip()).not.toBeInTheDocument());
    await user.click(chemistry());
    expect(skip()).toBeInTheDocument();
  });

  it('labels the icons in the visitor’s language', () => {
    open(<InterestsPage />, 'cs');
    expect(screen.getByRole('button', { name: interestsText.cs.playPhysics })).toBeInTheDocument();
  });
});

/* ── Activities ────────────────────────────────────────────────────────────── */
describe('Activities page', () => {
  it('shows mathematical logic with its three reasons', () => {
    open(<ActivitiesPage />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(activitiesText.en.title);
    expect(screen.getByRole('heading', { name: 'Mathematical logic' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: activitiesText.en.why })).toBeInTheDocument();
    for (const reason of ['Precise thinking', 'Roots of computer science', 'A bridge to mathematics']) {
      expect(screen.getByText(reason)).toBeInTheDocument();
    }
  });

  it('puts the formula rain behind the page, hidden from screen readers', () => {
    open(<ActivitiesPage />);
    expect(document.querySelector('canvas')).toHaveAttribute('aria-hidden', 'true');
  });
});

/* ── Future plans ──────────────────────────────────────────────────────────── */
describe('Future plans page', () => {
  const t = plansText.en;
  const branch = (name: string) => screen.getByRole('button', { name, expanded: undefined });
  const panelTitle = () => screen.queryByRole('heading', { level: 2 });

  it('starts with every branch folded and a hint listing the three goals', () => {
    open(<PlansPage />);
    for (const name of [t.mathTag, t.jobTag, t.startupTag]) {
      expect(branch(name)).toHaveAttribute('aria-expanded', 'false');
    }
    expect(screen.getByText(t.treeHint)).toBeInTheDocument();
    for (const title of [t.mathTitle, t.jobTitle, t.startupTitle]) {
      expect(screen.getByRole('button', { name: title })).toBeInTheDocument();
    }
  });

  it('unfolds a branch and shows its goal; clicking again folds it', async () => {
    const { user } = open(<PlansPage />);
    await user.click(branch(t.mathTag));
    expect(branch(t.mathTag)).toHaveAttribute('aria-expanded', 'true');
    expect(panelTitle()).toHaveTextContent(t.mathTitle);
    for (const area of ['Calculus', 'Mathematical logic', 'Linear algebra']) expect(screen.getByText(area)).toBeInTheDocument();
    await user.click(branch(t.mathTag));
    expect(branch(t.mathTag)).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText(t.treeHint)).toBeInTheDocument();
  });

  it('keeps only one goal open at a time', async () => {
    const { user } = open(<PlansPage />);
    await user.click(branch(t.mathTag));
    await user.click(branch(t.startupTag));
    expect(branch(t.mathTag)).toHaveAttribute('aria-expanded', 'false');
    expect(branch(t.startupTag)).toHaveAttribute('aria-expanded', 'true');
    expect(panelTitle()).toHaveTextContent(t.startupTitle);
    expect(screen.getByText(t.startupBadge)).toBeInTheDocument();
  });

  it('opens goals from the hint list too', async () => {
    const { user } = open(<PlansPage />);
    await user.click(screen.getByRole('button', { name: t.jobTitle }));
    expect(branch(t.jobTag)).toHaveAttribute('aria-expanded', 'true');
  });

  it('works from the keyboard with Enter and Space', async () => {
    const { user } = open(<PlansPage />);
    act(() => branch(t.jobTag).focus());
    await user.keyboard('{Enter}');
    expect(branch(t.jobTag)).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard(' ');
    expect(branch(t.jobTag)).toHaveAttribute('aria-expanded', 'false');
  });

  it('folds the branch from the panel’s close button', async () => {
    const { user } = open(<PlansPage />);
    await user.click(branch(t.startupTag));
    await user.click(screen.getByRole('button', { name: t.close }));
    expect(branch(t.startupTag)).toHaveAttribute('aria-expanded', 'false');
  });

  it.each([
    ['en', /800,000\s₸/],
    ['ru', /800\s000\s₸/],
    ['kk', /800\s000\s₸/],
    ['it', /800\.000\s₸/],
    ['cs', /800\s000\s₸/],
  ] as const)('writes the salary goal the %s way', async (lang, pattern) => {
    const { user } = open(<PlansPage />, lang);
    await user.click(branch(plansText[lang].jobTag));
    expect(screen.getAllByText(pattern).length).toBeGreaterThan(0);
  });
});

/* ── Projects ──────────────────────────────────────────────────────────────── */
describe('Projects page', () => {
  const NAMES = ['Image-to-text extractor', 'Digital book reading platform', 'Well-formed formula checker'];
  const poster = (name: string) => screen.getByRole('button', { name: `Tear off the poster: ${name}` });

  it('hangs one poster per project, all still whole', () => {
    open(<ProjectsPage />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveAccessibleName('Projects');
    expect(screen.getByText(projectsText.en.hint)).toBeInTheDocument();
    for (const name of NAMES) {
      expect(poster(name)).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByRole('heading', { name })).not.toBeInTheDocument();
    }
  });

  it.each([
    [NAMES[0], 'Built', ['Saves AI tokens', 'No image limits', 'Independent of AI'], /\.txt files/],
    [NAMES[1], 'In development', ['Progress synced across devices', 'Detailed statistics', 'Many ways to customize'], /all your devices/],
    [NAMES[2], 'Planned', ['My own proof', 'What classical checkers use', 'Building my own'], /logical formula is written correctly/],
  ])('pressing "%s" tears it off and shows the project', async (name, status, points, lead) => {
    const { user } = open(<ProjectsPage />);
    await user.click(poster(name));
    const heading = screen.getByRole('heading', { level: 2, name });
    expect(heading).toHaveFocus(); // keyboard and screen-reader users land on what appeared
    const card = heading.closest('article')!;
    expect(within(card).getByText(status)).toBeInTheDocument();
    expect(within(card).getByText(lead)).toBeInTheDocument();
    for (const point of points) expect(within(card).getByText(point)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: `Tear off the poster: ${name}` })).not.toBeInTheDocument();
  });

  it('tells the invariant story on the formula checker', async () => {
    const { user } = open(<ProjectsPage />);
    await user.click(poster(NAMES[2]));
    expect(screen.getByText(/I proved that every correctly written formula has an invariant/)).toBeInTheDocument();
    expect(screen.getByText(/classical formula checkers rely on/)).toBeInTheDocument();
  });

  it('tears only the poster that was pressed', async () => {
    const { user } = open(<ProjectsPage />);
    await user.click(poster(NAMES[1]));
    expect(poster(NAMES[0])).toBeInTheDocument();
    expect(poster(NAMES[2])).toBeInTheDocument();
  });

  it('tears with the keyboard too', async () => {
    const { user } = open(<ProjectsPage />);
    poster(NAMES[0]).focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('heading', { level: 2, name: NAMES[0] })).toHaveFocus();
  });

  it('can hang the poster back, and focus returns to it', async () => {
    const { user } = open(<ProjectsPage />);
    await user.click(poster(NAMES[0]));
    await user.click(screen.getByRole('button', { name: projectsText.en.rehang }));
    expect(poster(NAMES[0])).toHaveFocus();
    expect(screen.queryByRole('heading', { level: 2, name: NAMES[0] })).not.toBeInTheDocument();
  });

  it('with motion: the two halves fall away, then only scraps under the tape remain', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    setReducedMotion(false);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderWithProviders(<ProjectsPage />);
    await user.click(poster(NAMES[0]));
    expect(document.querySelectorAll('.tear-half')).toHaveLength(2);
    expect(screen.getByRole('heading', { level: 2, name: NAMES[0] })).toBeInTheDocument(); // the card is behind them
    act(() => vi.advanceTimersByTime(1300));
    expect(document.querySelectorAll('.tear-half')).toHaveLength(0);
    expect(document.querySelectorAll('.scrap')).toHaveLength(2);
  });

  it('with reduced motion: no falling halves, the card appears at once', async () => {
    const { user } = open(<ProjectsPage />);
    await user.click(poster(NAMES[0]));
    expect(document.querySelectorAll('.tear-half')).toHaveLength(0);
  });

  it.each([
    ['ru', 'Сорвать плакат: Платформа для чтения электронных книг', 'В разработке'],
    ['kk', 'Плакатты жұлу: Электрондық кітап оқу платформасы', 'Әзірленуде'],
    ['cs', 'Strhnout plakát: Platforma pro čtení digitálních knih', 'Ve vývoji'],
  ] as const)('speaks %s', async (lang, label, status) => {
    const { user } = open(<ProjectsPage />, lang);
    await user.click(screen.getByRole('button', { name: label }));
    expect(screen.getByText(status)).toBeInTheDocument();
  });
});
