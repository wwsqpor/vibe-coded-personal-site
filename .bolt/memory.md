# Project memory

## Product intent & audience

- Multi-language website with internationalization as a core feature.
- Audience spans multiple regions; content is fully translated per selected language.
- Site includes at least an About page and an Achievements page, plus shared navigation and footer.
- Likely a personal/portfolio or sports/achievement-oriented site (Italian strings reference olimpiade).

## Brand personality & voice

- Production-quality, polished presentation expected.
- Translations are full and idiomatic, not partial or placeholder.

## Visual design & UX direction

- Concept: "graph paper & ink" — a mathematician-engineer's notebook. Dark ink-navy is the default theme; light is a cool blue-grey paper.
- All colours are CSS variables in `src/index.css` (`--bg`, `--raised`, `--surface`, `--line`, `--fg`, `--muted`, `--accent`, `--brass`, `--danger`), exposed as Tailwind colours (`bg-bg`, `text-muted`, `bg-accent`, `text-brass`…). Never use raw Tailwind palette colours (blue-600, slate-…) or `dark:` variants in components.
- Accent: periwinkle (#8EAEF2 dark / #294FA8 light) for links, buttons, active states. Brass (#D9B26A) is used sparingly for mathematical touches only (hero curve, plan numbers, learning goals).
- Type: Literata (serif, `font-serif`) for headings; Golos Text (`font-sans`) for body/UI. Both cover Cyrillic-ext (Kazakh) and Latin-ext (Czech). No all-caps labels.
- Signature element: on About, a growth curve draws itself over graph paper behind the name, then keeps moving: a wave travels along it and the brass dots ride the crests (`HeroPlot` in Pages.tsx; WAVE/SPEED constants; pauses when off-screen; still with reduced motion).
- Hero name: letters fall from above and land with a squash/bounce when the About page is entered (`FallingName` in Pages.tsx, `.letter-fall` in index.css; LETTER_STAGGER/FALL_TIME). Not replayed on language/theme change; h1 keeps an aria-label with the full name.
- Disciplines page: an infinite logarithmic spiral (`Spiral` in DisciplinesPage.tsx). Subjects emerge near the glowing core, glide outward along the spiral while growing, fade at the edge and loop back (STEP/GROWTH/SPIN constants). Hover/focus pauses and shows the subject's area; mouse drag spins (with fling); touch taps show info; group filter dims other areas. A screen-reader-only grouped list mirrors the content. Styles: `.spiral-flow`, `.spiral-core`.
- Future plans page: a recursive (fractal) goal tree in `PlansPage.tsx` (`GoalTree`). One branch + one apple per goal (math red, job gold, startup green); clicking an apple/branch/label grows the branch (depth 4–7, leaves, 3 small sub-apples on math) and shows the goal in the side panel; one goal open at a time. Bark colour is the `--bark` token (`stroke-bark`/`fill-bark`). Tree CSS: `.tree-*` and `.apple-swing` in index.css.
- Achievements page sits in "open space": `src/components/GalaxyBackdrop.tsx` paints a Milky Way backdrop (fixed canvas, twinkling stars, occasional shooting star, scroll parallax); achievement blocks are soft space clouds (`src/components/CloudField.tsx`: overlapping radial-gradient puffs with a luminous rim, `.cloud-puff` breathing in index.css), spread far apart, always drifting (JS loop), draggable/flingable with mouse or pen (touch keeps normal scrolling), with a "Put them back" button. The page always uses the dark palette (App adds `dark` to the site wrapper on this page) so text stays readable on the galaxy.
- Activities page: `src/components/LogicRain.tsx` — Matrix-style digital rain of real logic formulas (teal trail, bright head, brass ⊢ ⊨ ≡ → ↔), fixed canvas backdrop. Content sits on dark glass panels; `.backdrop-halo` puts a soft dark glow behind text on the rain. Page always uses the dark palette (`DARK_PAGES` in App.tsx).
- Backdrops share `.vt-backdrop` (view transition) and `.backdrop-in` (fade in). The site wrapper has `overflow-x-clip` so decorations never cause sideways scrolling.
- Achievements page: `src/components/StarBurst.tsx` — stars and sparkles burst from behind the title to every edge of the screen (~2.6 s) on each visit; never blocks input; off with reduced motion.
- Interests page intro: `src/components/FluidIntro.tsx` — canvas animation of flasks pouring coloured liquids that pool and drain off-screen (~5 s). Plays ONLY when the shining Chemistry icon is pressed. Skippable with click/scroll/any key.
- Interests page physics: `src/components/PhysicsShow.tsx` — rockets launch and burst like fireworks, two atoms collide near the ground (flash, shockwaves, sparks, screen shake), then a nuclear mushroom cloud rises, cools from white-hot to grey and fades (~7 s; length set by MUSHROOM). Plays ONLY when the shining Physics icon is pressed.
- Pressable icons use the item flag `plays: 'chemistry' | 'physics'` in InterestsPage.tsx, styled with `.shine-btn` + `.twinkle` in index.css.
- Motion: View Transitions via `src/lib/transition.ts` — page changes, sliding nav/filter pills, circular theme reveal, language cross-fade, sign-in/out fade. Everything respects prefers-reduced-motion.
- Avoid identical card grids; pages use typographic lists with hairline rules. Shared pieces in `src/components/ui.tsx` (PageIntro, SectionTitle, Wordmark).
- Language switcher offers five options: English, Russian, Kazakh, Italian, Czech; language and theme persist in localStorage.
- About page hero includes a circular photo to the right of the name (placeholder `public/photo.svg`).

## Decisions, constraints & rationale

- Stack: Vite + React (JSX), Tailwind, React hooks, lucide-react. Pages: About, Achievements, Disciplines, Interests, Activities, Future plans (each extra page keeps its own translations in its component file).
- Import project modules via `@/` path alias (maps to `src/`).
- i18n implemented in-app: a language type/code union, a languages list, and a `ui` translations object keyed by language; a context provides the active language.
- When adding translations, Italian strings with apostrophes (e.g. `un'olimpiade`) require correct escaping to avoid breaking string literals.
- Photo field currently points to a placeholder SVG in `public/`; user will replace with `photo.jpg` or `photo.png` in `public/` and provide the filename to update the `img src`.
- Global authoring instructions live in `.bolt/prompt`; not duplicated here.

## Open questions & assumptions

- Assumes language codes are two-letter lowercase (e.g. `it`, `cs`, `en`, `ru`, `kk`).
- Assumes all pages route through the same translations context; if new pages are added they will need matching translations for all five languages.
- RTL support not yet indicated; Kazakh/Russian/Italian/Czech are all LTR.
- Exact shade of dark blue not specified; current implementation inferred appropriate blue/navy tones.
## Authentication

- One account, no sign-up. Set in `.env` (`SITE_USERNAME`, `SITE_PASSWORD`, optional `SITE_DISPLAY_NAME`); `.env` is gitignored, `.env.example` documents it. Never use a `VITE_` prefix for these.
- The site is split: public `src/App.tsx` + `LoginPage` + `src/i18n.ts` (sign-in text only); private `src/site/entry.tsx` (pages, header, footer) + `src/site/content.ts` (page text).
- `build/siteVault.ts` (Vite plugin) builds `src/site/entry.tsx` as a second entry, encrypts that chunk with AES-256-GCM (key = PBKDF2-SHA-256, 600k rounds, random salt, from "username\npassword"), emits `dist/vault.json`, deletes the plaintext chunk, and fails the build if any private module lands in a public chunk or the private entry uses `import()` or its own CSS.
- Browser: `src/auth/vault.ts` derives the key and decrypts; the site code runs from a Blob URL with imports pointed at the public chunks. Dev/tests (`__SITE_VAULT_DEV__`) use `virtual:site-vault` and import the site directly.
- `src/auth/keyStore.ts`: non-extractable CryptoKey in IndexedDB (memory fallback). Remember me = 30 days; otherwise tied to the tab via a random id in sessionStorage, max 12 h.
- Lockout (5 attempts, 30 s) persists in localStorage `auth-lockout`. Settings in `src/auth/config.ts`.
- Do not add page text to `src/i18n.ts` (a test enforces sign-in keys only); add it to `src/site/content.ts` or the page files.

## Tests

- Vitest + Testing Library (dev-only) — `npm test`. Config: `vitest.config.ts` (jsdom). Setup/stand-ins for browser APIs: `src/test/setup.ts`; helpers (seedSession, signIn, setPrefs, setReducedMotion): `src/test/utils.tsx`. Tests in `src/__tests__/`.
- Tests use the fixed account `test-user` / `test-pass-123` (TEST_ACCOUNT in build/siteVault.ts, mode 'test', 1,000 rounds); never the real `.env` account. `build.test.ts` runs a real production build and scans the output.
- Reduced motion is ON by default in tests; canvas getContext returns null so animations skip drawing.
- When adding texts, `i18n.test.ts` fails if any language misses a key — add all five.

## Projects page

- `src/components/ProjectsPage.tsx`: `projects` list (OCR extractor = built, reading platform = building, formula checker = planned), texts in 5 languages. In the menu between Activities and Future plans.
- Each project is a poster (`PosterFace`, sized in cqw inside `.poster-box`). Pressing tears it: two clip-path halves along a seeded jagged line fall away (`.tear-left/.tear-right`, 1.15 s), the card behind appears, scraps stay under the tape. Reduced motion: card appears at once. Focus moves to the card heading; "Hang the poster back" restores the poster and focus.
- The slot's spacer must stay `self-start`, or its 3:4 aspect widens the column when the card is taller.

