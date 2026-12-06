# Dmitriy — personal website

A personal website of Dmitriy, an Information Systems student at KBTU. It presents who I am, my achievements, the disciplines I have passed, my interests, extracurricular activities, projects and future plans, in five languages, behind a sign-in that encrypts the whole site.

Built with React, TypeScript, Vite and Tailwind CSS. Every animation is drawn with plain CSS, SVG or `<canvas>`; no animation libraries are used.

---

## Pages

| Page | What it shows |
| --- | --- |
| **Login** | Sign-in form for the one account set in `.env`; there is no sign-up. The pages are encrypted until it is used. |
| **About me** | The name falls in letter by letter; a growth curve with travelling dots moves on graph paper behind it. Facts about me and my goals. |
| **Achievements** | Achievements as soft clouds drifting in front of the Milky Way. Stars burst out when the page opens. Clouds can be dragged and flung with the mouse. |
| **Disciplines** | All 17 passed subjects travelling along an endless logarithmic spiral. Point at a subject to pause and see its area, drag to spin, filter by area. |
| **Interests** | What I love (maths, reading) and what I want to learn (physics, chemistry). The shining Chemistry icon plays a flask-pouring animation; the Physics icon launches rockets, collides atoms and ends with a mushroom cloud. |
| **Activities** | Mathematical logic, over a Matrix-style rain of real logic formulas. |
| **Projects** | Three projects as posters taped to the wall: the image-to-text extractor, the digital book reading platform and the well-formed formula checker. Pressing a poster tears it in two; the halves fall away and the project card behind it appears, with scraps left under the tape. |
| **Future plans** | A recursive (fractal) tree: one branch and one apple per goal. Clicking a branch grows it and shows the goal. |

Other features:

- **Five languages:** English, Russian, Kazakh, Italian and Czech, switchable at any time.
- **Dark and light themes.** Dark is the default; the switch animates as a circle spreading from the button. Achievements and Activities always use the dark palette because their backgrounds are dark.
- **Smooth transitions** between pages, languages and themes (View Transitions API, with a simple fade on older browsers).
- **Accessible:** keyboard navigation, visible focus, screen-reader text for the visual pages, and every animation is turned off or made still for visitors who prefer reduced motion.

---

## Getting started

**Requirements:** [Node.js](https://nodejs.org/) 20.19 or newer (Vite 7 needs it) and npm.

```bash
npm install        # install dependencies
npm run dev        # start the dev server at http://localhost:5173
```

Sign in with the account set in the `.env` file (see [Sign-in](#sign-in)). If there is no `.env` yet, copy `.env.example` to `.env` and fill it in; `npm run dev` and `npm run build` stop with a message until an account is set.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | TypeScript check without building |
| `npm run lint` | ESLint |
| `npm test` | Run all automated tests once |
| `npm run test:watch` | Re-run tests automatically while you edit |

---

## Tests

The project has 190 automated tests ([Vitest](https://vitest.dev/) + [Testing Library](https://testing-library.com/), development-only; they are not part of the website). Run them with:

```bash
npm test
```

They live in `src/__tests__/`, with shared helpers in `src/test/`:

| File | What it checks |
| --- | --- |
| `vault.test.ts` | Encryption: the vault opens only with the exact account, usernames are case-insensitive, any changed byte is rejected, fresh salt every build, no credentials inside, 600,000 rounds, and the build stops when `.env` has no account |
| `build.test.ts` | Runs a real production build and checks that no public file contains the username, password, display name or any page text, and that the vault opens with the account and only with it |
| `auth.test.tsx` | Sign-in rules, what is stored on the device (no credentials, key can't be read back), "Remember me" in the same and a new tab, expiry, a key from an old password, blocked browser storage, sign-out |
| `auth-unavailable.test.tsx` | When the encrypted site can't be downloaded: a clear message, not counted as a wrong password |
| `login-page.test.tsx` | The login form: empty fields, wrong password, lockout after too many attempts, its countdown, and that it survives a reload, Enter key, show/hide password, language and theme switching |
| `app-state.test.tsx` | Language and theme defaults, saving, invalid saved values, blocked storage, the translated page description, and the page-transition helper |
| `i18n.test.ts` | Every language has every text, none empty, same structure and placeholders; the public `i18n.ts` holds only sign-in text, the control labels and the page description |
| `navigation.test.tsx` | Menu, mobile menu, language menu, translated control labels, theme switch, dark pages, page titles, focus after navigation, signing out, footer and privacy notice |
| `pages.test.tsx` | Each page's content and interactions: falling name, star burst and galaxy, spiral filters and hover/tap/keyboard, animation buttons and skipping, goal tree, salary formatting in all languages, project posters (tearing, keyboard, focus, hanging back, reduced motion) |

Tests sign in with a fixed test account (`test-user`) that exists only in test runs, never with the real account from `.env`. They run with "reduced motion" on by default so endless animations stay quiet; tests that check an animation switch it off. Canvas drawing isn't available in the test browser, so the drawings themselves are checked visually rather than by tests.

---

## Sign-in

There is one account, and no sign-up. It is set in the **`.env`** file in the project folder:

```bash
SITE_USERNAME=guest
SITE_PASSWORD=Welcome2026
SITE_DISPLAY_NAME=Guest   # optional, shown in the header
```

`.env` is listed in `.gitignore`, so it is not committed. `.env.example` shows the format. After changing the account, run `npm run build` again (or restart `npm run dev`).

**How it works.** A site without a server can't check a password privately: anything the browser can compare against is visible to everyone. So instead of checking the password, the site is **encrypted** with it:

1. `npm run build` splits the site in two. The public part is only the sign-in screen. The private part is every page with its text, animations and contact details (`src/site/entry.tsx` and everything it uses).
2. The private part is encrypted with AES-256-GCM. The key comes from the username and password through PBKDF2-SHA-256 with 600,000 rounds and a random salt (`build/siteVault.ts`). The result is `dist/vault.json`; the readable private code is not written anywhere in `dist/`.
3. On the sign-in screen, the browser derives the key from what was typed and tries to decrypt `vault.json` (`src/auth/vault.ts`). A wrong username or password simply fails to decrypt.

So the public JavaScript contains no username, no password and no hash of them, and the pages can't be read or opened without the password. The build also checks itself: it stops with an error if any private code ends up in a public file.

**After signing in**, the key is kept so a reload doesn't ask again (`src/auth/keyStore.ts`). It is stored in IndexedDB as a non-extractable key: the site can use it, but it can't be read back out or turned into the password. Nothing about the account goes into localStorage or sessionStorage.
- Without "Remember me": until the tab closes, and at most 12 hours (`SESSION_HOURS`).
- With "Remember me": 30 days on that device (`REMEMBER_ME_DAYS`).
- Signing out deletes the key. Changing the password and rebuilding signs everyone out.

**Wrong attempts:** after 5 (`MAX_ATTEMPTS`) the form locks for 30 seconds (`LOCKOUT_SECONDS`), and the count survives a reload. These settings are in `src/auth/config.ts`.

**Limits to know about**
- **The password is the security.** Anyone can download `vault.json` and try passwords on their own computer, where no lockout applies. 600,000 rounds make each guess slow, but a short or common password (a word plus a year, like `Welcome2026`) can still be guessed. For real privacy use a long, random password, for example four or five unrelated words.
- **Not encrypted:** the sign-in screen, the page title and description in `index.html`, and files in `public/` (such as `public/photo.svg`). Don't put private information there.
- **"Remember me" trusts the device:** someone using the same browser profile can open the site until the key expires or you sign out.

---

---

## Project structure

```
├── AGENTS.md                   Instructions for AI coding agents: scope, commands, conventions, acceptance criteria
├── LICENSE                     Licence of the code and of the personal content
├── docs/diagrams/              PlantUML sources of the sequence and component diagrams
├── index.html                  Page shell, fonts, saved-theme script
├── public/photo.svg            Profile photo (placeholder)
├── .env                        ★ The sign-in account (not committed; see .env.example)
├── build/siteVault.ts          Build step that encrypts the private site into vault.json
├── tailwind.config.js          Colour tokens and fonts for Tailwind
├── vitest.config.ts            Test settings
└── src/
    ├── App.tsx                 Public part: shows the sign-in screen or the decrypted site
    ├── index.css               Theme colours, shared styles, CSS animations
    ├── i18n.ts                 Sign-in screen texts, control labels, privacy notice, page description (public)
    ├── site/                   Private part (encrypted in the build)
    │   ├── entry.tsx           The signed-in site: page switching, header, footer, dark pages
    │   ├── content.ts          Texts for About, Achievements and the menu
    │   └── text.ts             Combines public and private texts for the pages
    ├── auth/
    │   ├── config.ts           Sign-in settings (remember-me, lockout)
    │   ├── vault.ts            Key derivation, decrypting and loading the site
    │   ├── keyStore.ts         Keeps the key between reloads (IndexedDB)
    │   └── AuthContext.tsx     Sign-in, saved sign-in, sign-out
    ├── lib/transition.ts       View-transition helper
    ├── __tests__/              Automated tests (npm test)
    ├── test/                   Test setup and helpers
    ├── state/AppContext.tsx    Language and theme
    └── components/
        ├── Header.tsx, Footer.tsx, Controls.tsx, ui.tsx
        ├── LoginPage.tsx
        ├── Pages.tsx           About (falling name, moving curve) + Achievements
        ├── StarBurst.tsx       Achievements: star burst
        ├── GalaxyBackdrop.tsx  Achievements: Milky Way background
        ├── CloudField.tsx      Achievements: floating, draggable clouds
        ├── DisciplinesPage.tsx Disciplines: data + infinite spiral
        ├── InterestsPage.tsx   Interests: data + shining icons
        ├── FluidIntro.tsx      Interests: chemistry animation
        ├── PhysicsShow.tsx     Interests: physics animation
        ├── ActivitiesPage.tsx  Activities: data + layout
        ├── LogicRain.tsx       Activities: formula rain
        ├── ProjectsPage.tsx    Projects: data, posters and the tear
        └── PlansPage.tsx       Future plans: data + goal tree
```

---

## Changing content

Texts for About, Achievements and the menu live in **`src/site/content.ts`**; the sign-in screen's texts are in **`src/i18n.ts`**. Every other page keeps its own texts at the top of its file, in all five languages (`en`, `ru`, `kk`, `it`, `cs`). When adding text, add it to all five.

| To change… | Edit |
| --- | --- |
| Profile photo | Replace `public/photo.svg` (keep the name, or update the path in `Pages.tsx`) |
| About-me facts, goals, achievements | `src/site/content.ts` |
| Passed disciplines | `disciplines` list in `DisciplinesPage.tsx` (name in 5 languages + area) |
| Interests | `loves` and `toLearn` lists in `InterestsPage.tsx` |
| Extracurricular activities | `activities` list in `ActivitiesPage.tsx` |
| Projects (posters and cards) | `projects` list in `ProjectsPage.tsx` (texts in 5 languages, `status`: built / building / planned) |
| Future goals text | `plansText` in `PlansPage.tsx` |
| Salary goal | `TARGET_SALARY` in `PlansPage.tsx` |
| Contact email | `Footer.tsx` |

---

## Design and theming

- **Concept:** "graph paper and ink", a mathematician-engineer's notebook, in deep navy.
- **Colours** are CSS variables in `src/index.css` (`--bg`, `--surface`, `--fg`, `--muted`, `--accent`, `--brass`, `--bark`, …), with one set for light and one for dark. In components use the Tailwind names (`bg-bg`, `text-muted`, `bg-accent`, `text-brass`) rather than fixed colours, so both themes keep working.
- **Fonts:** [Literata](https://fonts.google.com/specimen/Literata) for headings and [Golos Text](https://fonts.google.com/specimen/Golos+Text) for body text, loaded from Google Fonts. Both support Kazakh and Czech characters.
- **Default theme:** dark. To start in light instead, change `'dark'` to `'light'` in `getInitialTheme` (`src/state/AppContext.tsx`) and `t !== 'light'` to `t === 'dark'` in the script in `index.html`.

### Animation settings

| Effect | Where | Setting |
| --- | --- | --- |
| Falling name | `Pages.tsx` | `LETTER_STAGGER`, `FALL_TIME` |
| Moving curve | `Pages.tsx` | `SPEED`, `WAVE` |
| Spiral speed | `DisciplinesPage.tsx` | `SPIN` |
| Mushroom cloud length | `PhysicsShow.tsx` | `MUSHROOM` |
| Formula rain colour | `LogicRain.tsx` | `RAIN`, `HEAD` (e.g. `'#3BFF7A'` for film green) |

---

## Deployment

The site is fully static. It is published on **InfinityFree** (free subdomain, HTTPS): <https://24b032103.fwh.is/>.

1. Run `npm run build`. It needs the account in `.env` and writes everything to `dist/`.
2. In the InfinityFree control panel, open the File Manager (or connect with FTP) and go to `htdocs/`.
3. Upload **the contents of `dist/`**: `index.html`, `.htaccess`, the `assets/` folder, `vault.json` and `photo.svg`. Do not upload the source code or a zip of it: the server does not build anything, and an upload of the source folder gives "403 Forbidden".
4. Install the free SSL certificate for the subdomain in the control panel and open the site with `https://`. `public/.htaccess` is copied into `dist/` by the build and redirects every `http://` request to `https://`; make sure it is uploaded too (some file managers hide files that start with a dot). The site must be served over HTTPS (or from `localhost`): browsers only offer the decryption functions on secure pages.
5. Open the public URL, sign in and check every page in Kazakh, Russian and English, on a desktop and on a phone.

Navigation happens inside one page, so no server routing rules are needed. The same `dist/` folder works on any other static host. If a host builds the site itself, `.env` isn't there (it isn't committed): add `SITE_USERNAME` and `SITE_PASSWORD` as environment variables in the host's settings. Never name them with a `VITE_` prefix, because Vite puts `VITE_` variables into the public JavaScript.

InfinityFree limits that matter here: HTML and JS files may be at most 1 MB and other files 10 MB (the largest file, `vault.json`, is about 210 kB); 50,000 hits per day; and a mandatory browser check that lets only browsers that run JavaScript and accept cookies open the site, so command-line tools and link checkers get the check page instead of the site.

---

## Diagrams

The sign-in sequence diagram and the component diagram are kept as editable PlantUML in `docs/diagrams/`. Render them with the VS Code PlantUML extension or at plantuml.com.

---

## License

The source code is under the MIT License. The personal content (texts about me, the project descriptions and the photo) is not: all rights reserved. See `LICENSE` for the details and for the licences of the reused libraries and fonts.

---

## Notes

- The project started from a Bolt (bolt.new) Vite + React + TypeScript starter. Its leftovers were removed: the unused `@supabase/supabase-js` dependency, the `.bolt/` folder, Bolt's default social-preview image and the starter package name.
- Instructions for AI coding agents are in `AGENTS.md`.
