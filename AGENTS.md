# AGENTS.md — instructions for AI coding agents

This file tells an AI coding assistant (Claude, Bolt, Copilot or similar) what this project is, how to work in it and when a change is finished. Read it, and `README.md`, before changing anything.

## Scope

A personal website of Dmitriy, a third-year software engineering student at KBTU, built for the Software Engineering course (TSIS #01).

- **Pages:** About me (home), Achievements, Disciplines, Interests, Activities, Projects, Future plans, and a sign-in screen.
- **Languages:** Kazakh, Russian and English are mandatory; Italian and Czech are extra. Every visible text, button, label, validation message and page title exists in all five.
- **Themes:** dark (default) and light.
- **Access:** one account, set in `.env` at build time. No sign-up, no password reset. The build encrypts every page into `vault.json`; the public JavaScript contains only the sign-in screen.
- **Hosting:** static files on InfinityFree over HTTPS. There is no server code and no database.

**Out of scope:** server code, databases, analytics, cookies, contact forms, sign-up, new runtime packages, a URL router (rejected for v1.0, see the report).

## Commands

| Command | Use |
| --- | --- |
| `npm install` | Install dependencies (Node.js 20.19 or newer) |
| `cp .env.example .env` | Create the account file, then set `SITE_USERNAME` and `SITE_PASSWORD` |
| `npm run dev` | Development server at http://localhost:5173 |
| `npm run typecheck` | TypeScript check (must pass) |
| `npm run lint` | ESLint (no errors allowed; the known warnings are react-refresh export warnings) |
| `npm test` | All automated tests (must pass) |
| `npm run build` | Production build into `dist/`; stops if private code or page text leaks into a public file |

## Repository map

- `src/App.tsx`, `src/components/LoginPage.tsx`, `src/auth/` — public part: sign-in, key derivation, decryption, key storage.
- `src/i18n.ts` — public text only: sign-in screen, control labels, privacy notice, page description. A test enforces this.
- `src/site/` — private part (encrypted at build time): page switching, titles, focus, and the About, Achievements and menu texts in `content.ts`.
- `src/components/*Page.tsx` — one file per page; each keeps its texts in a data block at the top, in all five languages.
- `build/siteVault.ts` — Vite plugin that encrypts the private bundle and checks for leaks.
- `src/__tests__/` — tests; `src/test/` — test helpers.
- `docs/diagrams/` — PlantUML sources of the sequence and component diagrams.

## Conventions

- TypeScript strict mode, React function components, Tailwind classes. Theme colours come from the CSS variables in `src/index.css`; never hard-code a theme colour.
- Import with the `@/` alias (`@/components/Foo`).
- Semantic HTML: one `h1` per page, real `button` elements for anything that can be pressed, `alt` text on images, `aria-current` on the current menu item.
- Every animation must stop or become still when the device asks for reduced motion.
- **No new runtime packages.** Development-only tools need the owner's approval.
- **Content must be true.** Never invent personal details, achievements, grades, employers or links. If a fact is missing, ask the owner. Never publish an address, phone number, grades or documents.
- **No secrets in the repository.** The account lives only in `.env` (git-ignored). Never put a username, password or hash in source code or comments.
- Translations: add every new text to all five languages. Kazakh and Russian must be reviewed by the owner.
- Commits: one logical change per commit, with a message that says what changed and why.

## Acceptance criteria (Definition of Done)

A change is done only when all of these hold:

1. `npm run typecheck` passes, `npm run lint` shows no errors and `npm test` passes; new behaviour has its own tests.
2. `npm run build` succeeds and its leak check passes (no account, password or page text in any public file).
3. The change works on desktop (1280 px) and phone (390 px) widths, in both themes, in Kazakh, Russian and English.
4. Keyboard use and reduced motion still work, and focus stays visible.
5. No private or invented information was added.
6. `README.md` is updated if commands, structure or deployment changed.

The user-level acceptance criteria (AC-01 to AC-20) and their tests are listed in the course report (`01_Report.pdf`, section "Requirements Traceability").
