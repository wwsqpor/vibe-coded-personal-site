import { useRef, useState, type ReactNode } from 'react';
import { Binary, Briefcase, Grid3x3, GraduationCap, MousePointerClick, Rocket, Sigma, Wallet, X, type LucideIcon } from 'lucide-react';
import { useApp } from '@/state/AppContext';
import type { Lang } from '@/i18n';
import { PageIntro } from '@/components/ui';

/* ─────────────────────────────────────────────────────────────────────────────
 *  FUTURE PLANS
 *  Change TARGET_SALARY to update the salary goal everywhere on the page.
 * ───────────────────────────────────────────────────────────────────────────── */

const TARGET_SALARY = 800_000; // tenge per month

type T = Record<Lang, string>;

const locales: Record<Lang, string> = { en: 'en-US', ru: 'ru-RU', kk: 'ru-KZ', it: 'it-IT', cs: 'cs-CZ' };
const formatTenge = (lang: Lang) => `${new Intl.NumberFormat(locales[lang]).format(TARGET_SALARY)}\u00A0₸`;

const mathFocus: { icon: LucideIcon; name: T }[] = [
  {
    icon: Sigma,
    name: { en: 'Calculus', ru: 'Математический анализ', kk: 'Математикалық талдау', it: 'Analisi matematica', cs: 'Matematická analýza' },
  },
  {
    icon: Binary,
    name: { en: 'Mathematical logic', ru: 'Математическая логика', kk: 'Математикалық логика', it: 'Logica matematica', cs: 'Matematická logika' },
  },
  {
    icon: Grid3x3,
    name: { en: 'Linear algebra', ru: 'Линейная алгебра', kk: 'Сызықтық алгебра', it: 'Algebra lineare', cs: 'Lineární algebra' },
  },
];

export const plansText = {
  en: {
    nav: 'Future plans',
    title: 'Future plans',
    intro: 'Where I am heading next — the goals I am working towards step by step.',
    mathTag: 'Knowledge',
    mathTitle: 'Take my math to the next level',
    mathText: 'I want to know mathematics at a much deeper level, with a special focus on three areas:',
    jobTag: 'Career',
    jobTitle: 'Land a well-paid job',
    jobText: 'Find a job where my skills are truly valued, with a salary above {amount} per month.',
    salaryLabel: 'Target salary',
    salaryPeriod: 'per month',
    startupTag: 'Entrepreneurship',
    startupTitle: 'Launch my own startup',
    startupText: 'If the opportunity arises, I want to found my own startup and build a product that people genuinely need.',
    startupBadge: 'If possible',
    treeHint: 'Click an apple or a branch to unfold a goal.',
    close: 'Fold the branch',
  },
  ru: {
    nav: 'Планы',
    title: 'Планы на будущее',
    intro: 'Куда я двигаюсь дальше — цели, к которым я иду шаг за шагом.',
    mathTag: 'Знания',
    mathTitle: 'Вывести математику на новый уровень',
    mathText: 'Хочу знать математику на гораздо более глубоком уровне, особенно три направления:',
    jobTag: 'Карьера',
    jobTitle: 'Найти высокооплачиваемую работу',
    jobText: 'Найти работу, где мои навыки по-настоящему ценят, с зарплатой выше {amount} в месяц.',
    salaryLabel: 'Целевая зарплата',
    salaryPeriod: 'в месяц',
    startupTag: 'Предпринимательство',
    startupTitle: 'Открыть свой стартап',
    startupText: 'Если появится возможность, хочу основать собственный стартап и создать продукт, который действительно нужен людям.',
    startupBadge: 'Если получится',
    treeHint: 'Нажмите на яблоко или ветку, чтобы раскрыть цель.',
    close: 'Свернуть ветку',
  },
  kk: {
    nav: 'Жоспарлар',
    title: 'Болашақ жоспарларым',
    intro: 'Әрі қарай қайда бет алатыным — қадам-қадаммен жететін мақсаттарым.',
    mathTag: 'Білім',
    mathTitle: 'Математиканы жаңа деңгейге көтеру',
    mathText: 'Математиканы әлдеқайда терең деңгейде білгім келеді, әсіресе үш бағыт бойынша:',
    jobTag: 'Мансап',
    jobTitle: 'Жоғары жалақылы жұмыс табу',
    jobText: 'Дағдыларым шынымен бағаланатын, айлық жалақысы {amount}-ден асатын жұмыс табу.',
    salaryLabel: 'Мақсатты жалақы',
    salaryPeriod: 'айына',
    startupTag: 'Кәсіпкерлік',
    startupTitle: 'Өз стартапымды ашу',
    startupText: 'Мүмкіндік туса, өз стартапымды құрып, адамдарға шынымен қажет өнім жасағым келеді.',
    startupBadge: 'Мүмкін болса',
    treeHint: 'Мақсатты ашу үшін алманы немесе бұтақты басыңыз.',
    close: 'Бұтақты жабу',
  },
  it: {
    nav: 'Piani',
    title: 'Piani futuri',
    intro: 'Dove sto andando: gli obiettivi verso cui lavoro passo dopo passo.',
    mathTag: 'Conoscenza',
    mathTitle: 'Portare la matematica a un livello superiore',
    mathText: 'Voglio conoscere la matematica a un livello molto più profondo, con particolare attenzione a tre aree:',
    jobTag: 'Carriera',
    jobTitle: 'Trovare un lavoro ben retribuito',
    jobText: 'Trovare un lavoro in cui le mie competenze siano davvero apprezzate, con uno stipendio superiore a {amount} al mese.',
    salaryLabel: 'Stipendio obiettivo',
    salaryPeriod: 'al mese',
    startupTag: 'Imprenditoria',
    startupTitle: 'Fondare la mia startup',
    startupText: 'Se ne avrò la possibilità, voglio fondare una mia startup e creare un prodotto di cui le persone abbiano davvero bisogno.',
    startupBadge: 'Se possibile',
    treeHint: 'Clicca su una mela o su un ramo per aprire un obiettivo.',
    close: 'Richiudi il ramo',
  },
  cs: {
    nav: 'Plány',
    title: 'Plány do budoucna',
    intro: 'Kam směřuji — cíle, ke kterým jdu krok za krokem.',
    mathTag: 'Znalosti',
    mathTitle: 'Posunout matematiku na vyšší úroveň',
    mathText: 'Chci ovládat matematiku na mnohem hlubší úrovni, se zvláštním důrazem na tři oblasti:',
    jobTag: 'Kariéra',
    jobTitle: 'Najít dobře placenou práci',
    jobText: 'Najít práci, kde si mých dovedností opravdu cení, s platem vyšším než {amount} měsíčně.',
    salaryLabel: 'Cílový plat',
    salaryPeriod: 'měsíčně',
    startupTag: 'Podnikání',
    startupTitle: 'Založit vlastní startup',
    startupText: 'Pokud to bude možné, chci založit vlastní startup a vytvořit produkt, který lidé skutečně potřebují.',
    startupBadge: 'Pokud to půjde',
    treeHint: 'Klepněte na jablko nebo větev a cíl se rozvine.',
    close: 'Složit větev',
  },
} satisfies Record<Lang, Record<string, string>>;

/* ─────────────────────────────────────────────────────────────────────────────
 *  The goal tree
 *  A recursive (fractal) tree: the trunk splits into one branch per goal, and
 *  every branch splits in two again and again. Folded branches show only their
 *  first forks; clicking a branch or its apple grows the rest of it (with
 *  leaves) and opens the goal's description. One apple = one goal; the maths
 *  branch also grows three small apples for its three focus areas.
 * ───────────────────────────────────────────────────────────────────────────── */

type GoalId = 'math' | 'job' | 'startup';
type Seg = { x1: number; y1: number; x2: number; y2: number; w: number; d: number };
type Tip = { x: number; y: number; a: number };

const MAX_DEPTH = 7; // depth of the recursion for an unfolded branch
const FOLDED_DEPTH = 3; // depth always visible
const APPLE: Record<GoalId, string> = { math: '#E0566E', job: '#E2B547', startup: '#7CC46B' };

// Deterministic random numbers so the tree looks the same on every visit.
function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function branch(x: number, y: number, ang: number, len: number, d: number, rnd: () => number, segs: Seg[], tips: Tip[]) {
  const x2 = x + Math.sin(ang) * len;
  const y2 = y - Math.cos(ang) * len;
  segs.push({ x1: x, y1: y, x2, y2, w: Math.max(1.2, 20 * Math.pow(0.66, d)), d });
  if (d >= MAX_DEPTH) {
    tips.push({ x: x2, y: y2, a: ang });
    return;
  }
  const spread = 0.36 + rnd() * 0.2;
  const tilt = (rnd() - 0.5) * 0.22;
  branch(x2, y2, ang - spread + tilt, len * (0.7 + rnd() * 0.08), d + 1, rnd, segs, tips);
  branch(x2, y2, ang + spread + tilt, len * (0.7 + rnd() * 0.08), d + 1, rnd, segs, tips);
}

const FORK = { x: 400, y: 450 };
const GROUND = 650;
const LIMBS: { id: GoalId; angle: number; len: number; seed: number }[] = [
  { id: 'math', angle: -0.9, len: 118, seed: 11 },
  { id: 'job', angle: 0.02, len: 112, seed: 23 },
  { id: 'startup', angle: 0.92, len: 118, seed: 37 },
];
const TREE = LIMBS.map((l) => {
  const segs: Seg[] = [];
  const tips: Tip[] = [];
  branch(FORK.x, FORK.y, l.angle, l.len, 1, rng(l.seed), segs, tips);
  const node = { x: segs[0].x2, y: segs[0].y2 };
  const side = l.angle < -0.2 ? -1 : 1;
  return { ...l, side, segs, tips, apple: { x: node.x + side * 20, y: node.y + 36, stemX: node.x, stemY: node.y } };
});
// Fit the drawing to the fully grown tree (plus room for labels).
const BOUNDS = (() => {
  const xs = TREE.flatMap((l) => l.segs.flatMap((sg) => [sg.x1, sg.x2]));
  const ys = TREE.flatMap((l) => l.segs.flatMap((sg) => [sg.y1, sg.y2]));
  const minX = Math.min(...xs, 230) - 24;
  const maxX = Math.max(...xs, 570) + 24;
  const minY = Math.min(...ys) - 20;
  return { x: minX, y: minY, w: maxX - minX, h: GROUND + 24 - minY };
})();
// Tapered trunk outline: wide at the roots, narrowing to the fork.
const TRUNK = `M${FORK.x - 30} ${GROUND} C ${FORK.x - 16} ${GROUND - 40}, ${FORK.x - 16} ${FORK.y + 90}, ${FORK.x - 11} ${FORK.y + 6}
  L ${FORK.x + 11} ${FORK.y + 6} C ${FORK.x + 16} ${FORK.y + 90}, ${FORK.x + 16} ${GROUND - 40}, ${FORK.x + 30} ${GROUND} Z`;

function Apple({ x, y, stemX, stemY, r, color, swing }: { x: number; y: number; stemX: number; stemY: number; r: number; color: string; swing?: boolean }) {
  const id = `apple-${color.slice(1)}`;
  return (
    <g className={swing ? 'apple-swing' : undefined} style={{ transformOrigin: `${stemX}px ${stemY}px` }}>
      <path d={`M${stemX} ${stemY} Q ${(stemX + x) / 2 + 3} ${stemY + 4} ${x} ${y - r + 1}`} className="stroke-bark" strokeWidth={2} fill="none" />
      <ellipse cx={x + r * 0.45} cy={y - r - 1} rx={r * 0.42} ry={r * 0.2} transform={`rotate(-25 ${x + r * 0.45} ${y - r - 1})`} fill="#5FB98A" />
      <circle cx={x} cy={y} r={r} fill={`url(#${id})`} />
      <ellipse cx={x - r * 0.35} cy={y - r * 0.35} rx={r * 0.28} ry={r * 0.18} fill="white" opacity={0.45} transform={`rotate(-35 ${x - r * 0.35} ${y - r * 0.35})`} />
    </g>
  );
}

function GoalTree({ open, onToggle, labels }: { open: GoalId | null; onToggle: (id: GoalId) => void; labels: Record<GoalId, string> }) {
  return (
    <svg viewBox={`${BOUNDS.x} ${BOUNDS.y} ${BOUNDS.w} ${BOUNDS.h}`} className="h-auto w-full select-none" role="group">
      <defs>
        {Object.values(APPLE).map((c) => (
          <radialGradient key={c} id={`apple-${c.slice(1)}`} cx="35%" cy="30%" r="75%">
            <stop offset="0" stopColor="white" stopOpacity="0.35" />
            <stop offset="0.25" stopColor={c} />
            <stop offset="1" stopColor={c} stopOpacity="0.85" />
          </radialGradient>
        ))}
      </defs>

      {/* Ground and roots */}
      <ellipse cx={FORK.x} cy={GROUND + 2} rx="250" ry="14" className="fill-fg/[0.06]" />
      <g className="stroke-bark" strokeLinecap="round" fill="none">
        <path className="tree-intro" pathLength={1} d={`M${FORK.x - 18} ${GROUND - 4} Q ${FORK.x - 60} ${GROUND + 2} ${FORK.x - 96} ${GROUND + 10}`} strokeWidth={6} />
        <path className="tree-intro" pathLength={1} d={`M${FORK.x + 18} ${GROUND - 4} Q ${FORK.x + 64} ${GROUND + 3} ${FORK.x + 104} ${GROUND + 12}`} strokeWidth={6} />
      </g>

      {/* Trunk */}
      <path d={TRUNK} className="trunk-in fill-bark" />

      {TREE.map((limb) => {
        const isOpen = open === limb.id;
        const mathApples = limb.id === 'math' ? [limb.tips[12], limb.tips[30], limb.tips[52]] : [];
        return (
          <g
            key={limb.id}
            className="tree-limb cursor-pointer outline-none"
            data-open={isOpen}
            role="button"
            tabIndex={0}
            aria-expanded={isOpen}
            aria-label={labels[limb.id]}
            onClick={() => onToggle(limb.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onToggle(limb.id);
              }
            }}
          >
            {/* Wide invisible stroke makes the whole branch easy to click. */}
            <line x1={FORK.x} y1={FORK.y} x2={limb.segs[0].x2} y2={limb.segs[0].y2} stroke="transparent" strokeWidth={46} strokeLinecap="round" />

            {limb.segs.map((sg, k) => (
              <line
                key={k}
                className={`tree-seg stroke-bark ${sg.d <= FOLDED_DEPTH ? 'tree-intro' : 'tree-grow'}`}
                style={{ ['--d' as string]: sg.d }}
                pathLength={1}
                x1={sg.x1}
                y1={sg.y1}
                x2={sg.x2}
                y2={sg.y2}
                strokeWidth={sg.w}
                strokeOpacity={1 - sg.d * 0.07}
                strokeLinecap="round"
              />
            ))}

            {limb.tips.map((tp, k) => (
              <ellipse
                key={`leaf-${k}`}
                className="tree-leaf"
                style={{ ['--k' as string]: k }}
                cx={tp.x}
                cy={tp.y}
                rx={9}
                ry={4}
                transform={`rotate(${(tp.a * 180) / Math.PI - 90} ${tp.x} ${tp.y})`}
                fill={k % 3 ? '#5FB98A' : '#7CC9A0'}
              />
            ))}

            {mathApples.map((tp, k) => (
              <g key={`sub-${k}`} className="tree-subapple" style={{ ['--k' as string]: k }}>
                <Apple x={tp.x + 3} y={tp.y + 18} stemX={tp.x} stemY={tp.y} r={11} color={APPLE.math} />
              </g>
            ))}

            <g className="tree-apple">
              <Apple {...limb.apple} r={22} color={APPLE[limb.id]} swing={!isOpen} />
            </g>
          </g>
        );
      })}

      {/* Labels on top of every branch so nothing hides them; they open their goal too. */}
      {TREE.map((limb) => (
        <text
          key={`label-${limb.id}`}
          x={limb.apple.x + limb.side * 32}
          y={limb.apple.y + 6}
          textAnchor={limb.side < 0 ? 'end' : 'start'}
          onClick={() => onToggle(limb.id)}
          aria-hidden
          className={`tree-label cursor-pointer font-serif transition-colors ${open === limb.id ? 'fill-fg' : 'fill-muted hover:fill-fg'}`}
        >
          {labels[limb.id]}
        </text>
      ))}
    </svg>
  );
}

export default function PlansPage() {
  const { lang } = useApp();
  const t = plansText[lang];
  const amount = formatTenge(lang);
  const [open, setOpen] = useState<GoalId | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const toggle = (id: GoalId) => {
    setOpen((cur) => (cur === id ? null : id));
    // On narrow screens the description is below the tree: once the branch has
    // finished growing, bring the description into view.
    if (window.innerWidth < 768 && open !== id) {
      window.setTimeout(() => panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 1300);
    }
  };

  const labels: Record<GoalId, string> = { math: t.mathTag, job: t.jobTag, startup: t.startupTag };
  const goals: { id: GoalId; icon: LucideIcon; title: string; body: ReactNode }[] = [
    {
      id: 'math',
      icon: GraduationCap,
      title: t.mathTitle,
      body: (
        <>
          <p className="mt-4 text-lg leading-relaxed text-muted">{t.mathText}</p>
          <ul className="mt-6 space-y-2.5">
            {mathFocus.map((f) => (
              <li key={f.name.en} className="flex items-center gap-3 text-[15px] text-fg">
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: APPLE.math }} />
                <f.icon className="h-4 w-4 text-accent" />
                {f.name[lang]}
              </li>
            ))}
          </ul>
        </>
      ),
    },
    {
      id: 'job',
      icon: Briefcase,
      title: t.jobTitle,
      body: (
        <>
          <p className="mt-4 text-lg leading-relaxed text-muted">{t.jobText.replace('{amount}', amount)}</p>
          <div className="mt-6 flex items-center gap-4 rounded-2xl border border-line bg-bg/60 px-5 py-4">
            <Wallet className="h-6 w-6 shrink-0 text-brass" />
            <div>
              <p className="text-sm text-muted">{t.salaryLabel}</p>
              <p className="mt-0.5 font-serif text-3xl font-medium tracking-[-0.02em] text-fg">
                <span className="whitespace-nowrap">&gt; {amount}</span>
                <span className="block font-sans text-base font-normal tracking-normal text-muted">{t.salaryPeriod}</span>
              </p>
            </div>
          </div>
        </>
      ),
    },
    {
      id: 'startup',
      icon: Rocket,
      title: t.startupTitle,
      body: (
        <>
          <p className="mt-4 text-lg leading-relaxed text-muted">{t.startupText}</p>
          <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-dashed border-brass/60 px-3.5 py-1.5 text-sm text-brass">
            <Rocket className="h-4 w-4" />
            {t.startupBadge}
          </p>
        </>
      ),
    },
  ];
  const current = goals.find((g) => g.id === open);

  return (
    <div className="page pb-24 sm:pb-32">
      <PageIntro title={t.title} intro={t.intro} />

      <div className="grid items-start gap-10 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-12">
        <div className="relative isolate">
          <div aria-hidden className="graph-paper absolute inset-0 -z-10 rounded-[2rem] [mask-image:radial-gradient(ellipse_70%_70%_at_50%_55%,black_30%,transparent_80%)]" />
          <GoalTree open={open} onToggle={toggle} labels={labels} />
        </div>

        <div ref={panelRef} className="scroll-mt-24 md:sticky md:top-24">
          {current ? (
            <div key={current.id} className="pop-in rounded-[1.75rem] border border-line bg-raised p-7 sm:p-8">
              <div className="flex items-center justify-between gap-4">
                <p className="flex items-center gap-2 text-sm text-muted">
                  <span className="h-3.5 w-3.5 rounded-full" style={{ background: APPLE[current.id] }} />
                  <current.icon className="h-4 w-4 text-accent" />
                  {labels[current.id]}
                </p>
                <button onClick={() => setOpen(null)} aria-label={t.close} title={t.close} className="icon-btn -mr-2">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <h2 className="mt-4 text-3xl font-medium leading-tight tracking-[-0.02em]">{current.title}</h2>
              {current.body}
            </div>
          ) : (
            <div key="hint" className="pop-in rounded-[1.75rem] border border-dashed border-line p-7 sm:p-8">
              <p className="flex items-start gap-3 text-muted">
                <MousePointerClick className="mt-0.5 h-5 w-5 shrink-0 text-brass" />
                {t.treeHint}
              </p>
              <ul className="mt-6 space-y-2">
                {goals.map((g) => (
                  <li key={g.id}>
                    <button
                      onClick={() => toggle(g.id)}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-fg/[0.05]"
                    >
                      <span className="h-3.5 w-3.5 shrink-0 rounded-full" style={{ background: APPLE[g.id] }} />
                      <span className="font-serif text-lg text-fg">{g.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
