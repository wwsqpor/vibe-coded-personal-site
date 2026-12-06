import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '@/App';
import { disciplinesText } from '@/components/DisciplinesPage';
import { interestsText } from '@/components/InterestsPage';
import { activitiesText } from '@/components/ActivitiesPage';
import { plansText } from '@/components/PlansPage';
import { projectsText } from '@/components/ProjectsPage';
import { loadKey } from '@/auth/keyStore';
import { seedSession, setPrefs, signIn, siteOpened, siteText as ui } from '@/test/utils';

/** Opens the site already signed in and waits until it is on screen. */
const openSite = async () => {
  await seedSession();
  const user = userEvent.setup();
  render(<App />);
  await siteOpened();
  return user;
};
const mainNav = () => screen.getAllByRole('navigation', { name: 'Main' })[0];
const h1 = () => screen.getByRole('heading', { level: 1 });

// Menu label → page title, in English.
const PAGES: [string, string][] = [
  [ui.en.navAchievements, ui.en.achievementsTitle],
  [disciplinesText.en.nav, disciplinesText.en.title],
  [interestsText.en.nav, interestsText.en.title],
  [activitiesText.en.nav, activitiesText.en.title],
  [projectsText.en.nav, projectsText.en.title],
  [plansText.en.nav, plansText.en.title],
  [ui.en.navAbout, 'Dmitriy'],
];

describe('header navigation', () => {
  it('opens on the About page with seven menu items', async () => {
    await openSite();
    expect(h1()).toHaveAccessibleName('Dmitriy');
    const items = within(mainNav()).getAllByRole('button');
    expect(items.map((b) => b.textContent)).toEqual([
      ui.en.navAbout,
      ui.en.navAchievements,
      disciplinesText.en.nav,
      interestsText.en.nav,
      activitiesText.en.nav,
      projectsText.en.nav,
      plansText.en.nav,
    ]);
    expect(within(mainNav()).getByRole('button', { name: ui.en.navAbout })).toHaveAttribute('aria-current', 'page');
  });

  it.each(PAGES)('"%s" opens the page titled "%s"', async (label, title) => {
    const user = await openSite();
    if (label === ui.en.navAbout) await user.click(within(mainNav()).getByRole('button', { name: ui.en.navAchievements }));
    await user.click(within(mainNav()).getByRole('button', { name: label }));
    expect(h1()).toHaveAccessibleName(title);
    expect(within(mainNav()).getByRole('button', { name: label })).toHaveAttribute('aria-current', 'page');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('visits every page in a row without errors', async () => {
    const user = await openSite();
    for (const [label, title] of PAGES) {
      await user.click(within(mainNav()).getByRole('button', { name: label }));
      expect(h1()).toHaveAccessibleName(title);
    }
  });

  it('clicking the current page again keeps the visitor there', async () => {
    const user = await openSite();
    await user.click(within(mainNav()).getByRole('button', { name: plansText.en.nav }));
    await user.click(within(mainNav()).getByRole('button', { name: plansText.en.nav }));
    expect(h1()).toHaveAccessibleName(plansText.en.title);
  });

  it('the name in the header goes back to About', async () => {
    const user = await openSite();
    await user.click(within(mainNav()).getByRole('button', { name: interestsText.en.nav }));
    await user.click(screen.getByRole('button', { name: /Dmitriy/ }));
    expect(h1()).toHaveAccessibleName('Dmitriy');
  });

  it('"See my achievements" on the About page opens Achievements', async () => {
    const user = await openSite();
    await user.click(screen.getByRole('button', { name: ui.en.heroCta }));
    expect(h1()).toHaveAccessibleName(ui.en.achievementsTitle);
  });
});

describe('mobile menu', () => {
  it('opens, navigates and closes again', async () => {
    const user = await openSite();
    expect(screen.getAllByRole('navigation', { name: 'Main' })).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Open or close the menu' }));
    const menus = screen.getAllByRole('navigation', { name: 'Main' });
    expect(menus).toHaveLength(2);
    await user.click(within(menus[1]).getByRole('button', { name: plansText.en.nav }));
    expect(h1()).toHaveAccessibleName(plansText.en.title);
    expect(screen.getAllByRole('navigation', { name: 'Main' })).toHaveLength(1);
  });

  it('can be closed with the same button', async () => {
    const user = await openSite();
    const toggle = screen.getByRole('button', { name: 'Open or close the menu' });
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('has a working sign-out button', async () => {
    const user = await openSite();
    await user.click(screen.getByRole('button', { name: 'Open or close the menu' }));
    const menu = screen.getAllByRole('navigation', { name: 'Main' })[1];
    expect(within(menu).getByText('Test user')).toBeInTheDocument();
    await user.click(within(menu).getByRole('button', { name: ui.en.authLogout }));
    expect(screen.getByRole('heading', { name: ui.en.authTitle })).toBeInTheDocument();
  });
});

describe('language menu', () => {
  it('lists the five languages and marks the current one', async () => {
    const user = await openSite();
    await user.click(screen.getByRole('button', { name: 'Change language' }));
    const options = within(screen.getByRole('listbox')).getAllByRole('option');
    expect(options).toHaveLength(5);
    expect(options.filter((o) => o.getAttribute('aria-selected') === 'true').map((o) => o.textContent)).toEqual(['English']);
  });

  it('changes every text and keeps the current page', async () => {
    const user = await openSite();
    await user.click(within(mainNav()).getByRole('button', { name: plansText.en.nav }));
    await user.click(screen.getByRole('button', { name: 'Change language' }));
    await user.click(screen.getByRole('option', { name: 'Čeština' }));
    expect(h1()).toHaveAccessibleName(plansText.cs.title);
    expect(within(mainNav()).getByRole('button', { name: ui.cs.navAbout })).toBeInTheDocument();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('closes with Escape', async () => {
    const user = await openSite();
    await user.click(screen.getByRole('button', { name: 'Change language' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('closes when clicking elsewhere', async () => {
    const user = await openSite();
    await user.click(screen.getByRole('button', { name: 'Change language' }));
    await user.click(h1());
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it.each([
    ['ru', 'Русский'],
    ['kk', 'Қазақша'],
  ] as const)('translates the language, theme and menu buttons (%s)', async (lang, option) => {
    const user = await openSite();
    await user.click(screen.getByRole('button', { name: ui.en.changeLanguage }));
    await user.click(screen.getByRole('option', { name: option }));
    expect(screen.getByRole('button', { name: ui[lang].changeLanguage })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: ui[lang].toggleTheme })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: ui[lang].toggleMenu })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: ui.en.changeLanguage })).not.toBeInTheDocument();
  });

  it('opens in the saved language', async () => {
    setPrefs({ lang: 'it' });
    await openSite();
    expect(within(mainNav()).getByRole('button', { name: ui.it.navAbout })).toBeInTheDocument();
  });
});

describe('theme', () => {
  it('switches between dark and light', async () => {
    const user = await openSite();
    await user.click(screen.getByRole('button', { name: 'Toggle theme' }));
    expect(document.documentElement).not.toHaveClass('dark');
    await user.click(screen.getByRole('button', { name: 'Toggle theme' }));
    expect(document.documentElement).toHaveClass('dark');
  });

  it.each([
    [ui.en.navAchievements, true],
    [activitiesText.en.nav, true],
    [disciplinesText.en.nav, false],
    [plansText.en.nav, false],
  ])('in light theme, "%s" uses the dark palette: %s', async (label, dark) => {
    setPrefs({ theme: 'light' });
    const user = await openSite();
    await user.click(within(mainNav()).getByRole('button', { name: label }));
    const wrapper = screen.getByRole('main').parentElement!;
    expect(wrapper.classList.contains('dark')).toBe(dark);
  });
});

describe('signing out and account area', () => {
  it('shows the account initial with a tooltip', async () => {
    await openSite();
    expect(screen.getByTitle(`${ui.en.authSignedInAs} Test user`)).toHaveTextContent('T');
  });

  it('signs out from the header and clears the session', async () => {
    const user = await openSite();
    await user.click(screen.getByRole('button', { name: ui.en.authLogout }));
    expect(await screen.findByRole('heading', { name: ui.en.authTitle })).toBeInTheDocument();
    await waitFor(async () => expect(await loadKey()).toBeNull());
    expect(sessionStorage.getItem('auth-tab')).toBeNull();
  });

  it('starts again on About after signing out and back in', async () => {
    const user = await openSite();
    await user.click(within(mainNav()).getByRole('button', { name: plansText.en.nav }));
    await user.click(screen.getByRole('button', { name: ui.en.authLogout }));
    await signIn(user);
    expect(await screen.findByRole('heading', { level: 1, name: 'Dmitriy' }, { timeout: 4000 })).toBeInTheDocument();
    expect(screen.getByTitle(`${ui.en.authSignedInAs} Test user`)).toHaveTextContent('T');
  });
});

describe('footer', () => {
  it('links to the contact email', async () => {
    await openSite();
    expect(screen.getByRole('link', { name: /@kbtu\.kz/ })).toHaveAttribute('href', expect.stringMatching(/^mailto:.+@kbtu\.kz$/));
  });
});

describe('page titles, focus and privacy', () => {
  it('gives every page its own browser-tab title', async () => {
    const user = await openSite();
    expect(document.title).toBe(`${ui.en.navAbout} — Dmitriy`);
    for (const [label, title] of PAGES.slice(0, -1)) {
      await user.click(within(mainNav()).getByRole('button', { name: label }));
      expect(document.title).toBe(`${title} — Dmitriy`);
    }
  });

  it('translates the title with the language', async () => {
    const user = await openSite();
    await user.click(within(mainNav()).getByRole('button', { name: projectsText.en.nav }));
    await user.click(screen.getByRole('button', { name: 'Change language' }));
    await user.click(screen.getByRole('option', { name: 'Қазақша' }));
    expect(document.title).toBe(`${projectsText.kk.title} — Dmitriy`);
  });

  it('moves focus to the new page heading after navigating, but not on first load', async () => {
    const user = await openSite();
    expect(h1()).not.toHaveFocus();
    await user.click(within(mainNav()).getByRole('button', { name: disciplinesText.en.nav }));
    expect(h1()).toHaveAccessibleName(disciplinesText.en.title);
    expect(h1()).toHaveFocus();
  });

  it('shows the privacy notice in the footer', async () => {
    await openSite();
    expect(screen.getByRole('contentinfo')).toHaveTextContent(/no cookies or analytics/);
    expect(screen.getByRole('contentinfo')).toHaveTextContent(/no address, phone number, grades or documents/);
  });
});
