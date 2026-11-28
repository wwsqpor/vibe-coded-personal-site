import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { BrainCircuit, CircleCheck, Code2, Server, Sigma, type LucideIcon } from 'lucide-react';
import { useApp } from '@/state/AppContext';
import type { Lang } from '@/i18n';
import { PageIntro } from '@/components/ui';
import { prefersReducedMotion, transition } from '@/lib/transition';

/* ─────────────────────────────────────────────────────────────────────────────
 *  PASSED DISCIPLINES
 *  To add a discipline: add an entry to `disciplines` with its name in all five
 *  languages and the group it belongs to.
 * ───────────────────────────────────────────────────────────────────────────── */

type GroupId = 'programming' | 'math' | 'systems' | 'data';
type Translated = Record<Lang, string>;

const disciplines: { group: GroupId; name: Translated }[] = [
  {
    group: 'programming',
    name: {
      en: 'Introduction to Programming',
      ru: 'Введение в программирование',
      kk: 'Бағдарламалауға кіріспе',
      it: 'Introduzione alla programmazione',
      cs: 'Úvod do programování',
    },
  },
  {
    group: 'programming',
    name: {
      en: 'Object-Oriented Programming (OOP)',
      ru: 'Объектно-ориентированное программирование (ООП)',
      kk: 'Объектіге бағытталған бағдарламалау (ОББ)',
      it: 'Programmazione orientata agli oggetti (OOP)',
      cs: 'Objektově orientované programování (OOP)',
    },
  },
  {
    group: 'programming',
    name: {
      en: 'Data Structures and Algorithms',
      ru: 'Структуры данных и алгоритмы',
      kk: 'Деректер құрылымдары және алгоритмдер',
      it: 'Strutture dati e algoritmi',
      cs: 'Datové struktury a algoritmy',
    },
  },
  {
    group: 'programming',
    name: {
      en: 'Web and Mobile Development',
      ru: 'Веб- и мобильная разработка',
      kk: 'Веб және мобильді әзірлеу',
      it: 'Sviluppo web e mobile',
      cs: 'Vývoj webových a mobilních aplikací',
    },
  },
  {
    group: 'programming',
    name: {
      en: 'Software Engineering',
      ru: 'Программная инженерия',
      kk: 'Бағдарламалық инженерия',
      it: 'Ingegneria del software',
      cs: 'Softwarové inženýrství',
    },
  },
  {
    group: 'math',
    name: {
      en: 'Discrete Mathematics',
      ru: 'Дискретная математика',
      kk: 'Дискретті математика',
      it: 'Matematica discreta',
      cs: 'Diskrétní matematika',
    },
  },
  {
    group: 'math',
    name: {
      en: 'Calculus and Linear Algebra',
      ru: 'Математический анализ и линейная алгебра',
      kk: 'Математикалық талдау және сызықтық алгебра',
      it: 'Analisi matematica e algebra lineare',
      cs: 'Matematická analýza a lineární algebra',
    },
  },
  {
    group: 'math',
    name: {
      en: 'Probability and Statistics',
      ru: 'Теория вероятностей и статистика',
      kk: 'Ықтималдықтар теориясы және статистика',
      it: 'Probabilità e statistica',
      cs: 'Pravděpodobnost a statistika',
    },
  },
  {
    group: 'math',
    name: {
      en: 'Theory of Computation',
      ru: 'Теория вычислений',
      kk: 'Есептеу теориясы',
      it: 'Teoria della computazione',
      cs: 'Teorie výpočtů',
    },
  },
  {
    group: 'systems',
    name: {
      en: 'Computer Architecture',
      ru: 'Архитектура компьютера',
      kk: 'Компьютер архитектурасы',
      it: 'Architettura dei calcolatori',
      cs: 'Architektura počítačů',
    },
  },
  {
    group: 'systems',
    name: {
      en: 'Operating Systems',
      ru: 'Операционные системы',
      kk: 'Операциялық жүйелер',
      it: 'Sistemi operativi',
      cs: 'Operační systémy',
    },
  },
  {
    group: 'systems',
    name: {
      en: 'Computer Networks',
      ru: 'Компьютерные сети',
      kk: 'Компьютерлік желілер',
      it: 'Reti di calcolatori',
      cs: 'Počítačové sítě',
    },
  },
  {
    group: 'data',
    name: {
      en: 'Database Management Systems',
      ru: 'Системы управления базами данных',
      kk: 'Деректер қорын басқару жүйелері',
      it: 'Sistemi di gestione di basi di dati',
      cs: 'Systémy řízení báze dat',
    },
  },
  {
    group: 'data',
    name: {
      en: 'Cybersecurity and Cryptography',
      ru: 'Кибербезопасность и криптография',
      kk: 'Киберқауіпсіздік және криптография',
      it: 'Cybersicurezza e crittografia',
      cs: 'Kybernetická bezpečnost a kryptografie',
    },
  },
  {
    group: 'data',
    name: {
      en: 'Artificial Intelligence and Machine Learning',
      ru: 'Искусственный интеллект и машинное обучение',
      kk: 'Жасанды интеллект және машиналық оқыту',
      it: 'Intelligenza artificiale e apprendimento automatico',
      cs: 'Umělá inteligence a strojové učení',
    },
  },
  {
    group: 'systems',
    name: {
      en: 'Cloud Computing and DevOps',
      ru: 'Облачные вычисления и DevOps',
      kk: 'Бұлттық есептеулер және DevOps',
      it: 'Cloud computing e DevOps',
      cs: 'Cloud computing a DevOps',
    },
  },
  {
    group: 'programming',
    name: {
      en: 'Human-Computer Interaction (HCI)',
      ru: 'Человеко-компьютерное взаимодействие (HCI)',
      kk: 'Адам мен компьютердің өзара әрекеттесуі (HCI)',
      it: 'Interazione uomo-macchina (HCI)',
      cs: 'Interakce člověka s počítačem (HCI)',
    },
  },
];

const groups: { id: GroupId; icon: LucideIcon; name: Translated }[] = [
  {
    id: 'programming',
    icon: Code2,
    name: {
      en: 'Programming & Software Engineering',
      ru: 'Программирование и разработка ПО',
      kk: 'Бағдарламалау және БҚ әзірлеу',
      it: 'Programmazione e ingegneria del software',
      cs: 'Programování a softwarové inženýrství',
    },
  },
  {
    id: 'math',
    icon: Sigma,
    name: {
      en: 'Mathematics & Theory',
      ru: 'Математика и теория',
      kk: 'Математика және теория',
      it: 'Matematica e teoria',
      cs: 'Matematika a teorie',
    },
  },
  {
    id: 'systems',
    icon: Server,
    name: {
      en: 'Systems & Infrastructure',
      ru: 'Системы и инфраструктура',
      kk: 'Жүйелер және инфрақұрылым',
      it: 'Sistemi e infrastrutture',
      cs: 'Systémy a infrastruktura',
    },
  },
  {
    id: 'data',
    icon: BrainCircuit,
    name: {
      en: 'Data, Security & AI',
      ru: 'Данные, безопасность и ИИ',
      kk: 'Деректер, қауіпсіздік және ЖИ',
      it: 'Dati, sicurezza e IA',
      cs: 'Data, bezpečnost a AI',
    },
  },
];

export const disciplinesText = {
  en: {
    nav: 'Disciplines',
    title: 'Disciplines I passed',
    intro: 'Every course I have successfully completed so far — the foundation of my journey in software engineering.',
    statPassed: 'Disciplines passed',
    statAreas: 'Subject areas',
    all: 'All',
    passed: 'Passed',
    hint: 'Point at a subject to stop the spiral, or drag it to spin.',
    hintTouch: 'Tap a subject to see its area.',
  },
  ru: {
    nav: 'Дисциплины',
    title: 'Сданные дисциплины',
    intro: 'Все курсы, которые я успешно сдал на данный момент, — фундамент моего пути в программной инженерии.',
    statPassed: 'Сдано дисциплин',
    statAreas: 'Направлений',
    all: 'Все',
    passed: 'Сдано',
    hint: 'Наведите на предмет, чтобы остановить спираль, или крутите её мышкой.',
    hintTouch: 'Нажмите на предмет, чтобы увидеть его направление.',
  },
  kk: {
    nav: 'Пәндер',
    title: 'Тапсырған пәндерім',
    intro: 'Осы уақытқа дейін сәтті тапсырған барлық курстарым — бағдарламалық инженериядағы жолымның негізі.',
    statPassed: 'Тапсырылған пәндер',
    statAreas: 'Бағыттар',
    all: 'Барлығы',
    passed: 'Тапсырылды',
    hint: 'Спиральды тоқтату үшін пәнге меңзеңіз немесе оны тінтуірмен айналдырыңыз.',
    hintTouch: 'Бағытын көру үшін пәнді басыңыз.',
  },
  it: {
    nav: 'Discipline',
    title: 'Discipline superate',
    intro: 'Tutti i corsi che ho superato finora: le fondamenta del mio percorso nell’ingegneria del software.',
    statPassed: 'Discipline superate',
    statAreas: 'Aree tematiche',
    all: 'Tutte',
    passed: 'Superato',
    hint: 'Punta una materia per fermare la spirale, oppure trascinala per farla girare.',
    hintTouch: 'Tocca una materia per vederne l\u2019area.',
  },
  cs: {
    nav: 'Předměty',
    title: 'Absolvované předměty',
    intro: 'Všechny kurzy, které jsem dosud úspěšně absolvoval — základ mé cesty k softwarovému inženýrství.',
    statPassed: 'Absolvovaných předmětů',
    statAreas: 'Oborových oblastí',
    all: 'Vše',
    passed: 'Splněno',
    hint: 'Najeďte na předmět a spirála se zastaví, nebo ji roztočte myší.',
    hintTouch: 'Klepněte na předmět a uvidíte jeho oblast.',
  },
} satisfies Record<Lang, Record<string, string>>;

/* ─────────────────────────────────────────────────────────────────────────────
 *  The infinite spiral
 *  Subjects sit on a logarithmic spiral (r = r₀·e^{kθ}). A log spiral looks the
 *  same at every scale, so as the subjects glide outward — born at the glowing
 *  centre, growing as they travel, fading out at the edge and returning to the
 *  centre — the spiral seems to go on forever.
 * ───────────────────────────────────────────────────────────────────────────── */

const GROUP_COLOR: Record<GroupId, string> = {
  programming: 'rgb(var(--accent))',
  math: 'rgb(var(--brass))',
  systems: '#45BFAE',
  data: '#A08AEC',
};

const N = disciplines.length;
const STEP = Math.PI * 2 * 0.24; // angle between neighbouring subjects
const SPAN = N * STEP; // one full cycle of all subjects (~4 turns)
const GROWTH = 2; // the spiral doubles in size every turn
const K = Math.log(GROWTH) / (Math.PI * 2);
const BASE = -Math.PI / 2; // start at the top
const SPIN = (Math.PI * 2) / 26; // auto-spin: one turn every 26 s
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mod = (a: number, n: number) => ((a % n) + n) % n;

function geometry(w: number, h: number) {
  const R = Math.hypot(w, h) * 0.5;
  const rMin = R / Math.exp(K * SPAN);
  return { cx: w / 2, cy: h / 2, R, rMin };
}

function Spiral({ filter, lang, t }: { filter: GroupId | 'all'; lang: Lang; t: (typeof disciplinesText)[Lang] }) {
  const box = useRef<HTMLDivElement>(null);
  const els = useRef<(HTMLButtonElement | null)[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [active, setActive] = useState<number | null>(null);
  const sim = useRef({ p: 0, paused: false, pauseUntil: 0, vel: 0, drag: null as null | { a: number; p: number; lastA: number; lastT: number } });
  const filterRef = useRef(filter);
  filterRef.current = filter;

  // Track the container size.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Animation loop: move every subject along the spiral.
  useEffect(() => {
    if (!size.w) return;
    const still = prefersReducedMotion();
    const { cx, cy, rMin } = geometry(size.w, size.h);
    const small = size.w < 560;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(1 / 30, (now - last) / 1000);
      last = now;
      const st = sim.current;
      if (!st.drag) {
        const paused = st.paused || now < st.pauseUntil;
        st.p += (still || paused ? 0 : SPIN * dt) + st.vel * dt;
        st.vel *= Math.exp(-2.5 * dt);
      }
      for (let i = 0; i < N; i++) {
        const el = els.current[i];
        if (!el) continue;
        const u = mod(st.p - i * STEP, SPAN);
        const r = rMin * Math.exp(K * u);
        const a = u + BASE;
        const x = cx + r * Math.cos(a);
        const y = cy + r * Math.sin(a);
        // Subjects emerge a little way out from the core (the very centre is
        // left to the spiral converging into its glow), grow as they travel
        // and fade away near the edge.
        const born = small ? 0.44 : 0.36; // phones: emerge later to keep it uncluttered
        const scale = (small ? 0.66 : 0.6) + (small ? 0.36 : 0.45) * smooth(SPAN * born, SPAN * 0.9, u);
        const fade = smooth(SPAN * born, SPAN * (born + 0.14), u) * (1 - smooth(SPAN - STEP * 1.3, SPAN, u));
        const dim = filterRef.current !== 'all' && disciplines[i].group !== filterRef.current;
        el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
        el.style.opacity = (fade * (dim ? 0.14 : 1)).toFixed(3);
        el.style.zIndex = String(Math.round(r));
        el.style.pointerEvents = fade > 0.3 && !dim ? 'auto' : 'none';
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [size]);

  // The spiral line itself (static: the subjects slide along it).
  const { cx, cy, rMin } = geometry(size.w, size.h);
  const arm = (offset: number) => {
    const pts: string[] = [];
    for (let u = -1.2; u <= SPAN + 3; u += 0.05) {
      const r = rMin * Math.exp(K * u);
      pts.push(`${(cx + r * Math.cos(u + BASE + offset)).toFixed(1)} ${(cy + r * Math.sin(u + BASE + offset)).toFixed(1)}`);
    }
    return `M${pts.join(' L')}`;
  };

  // Drag (mouse / pen) to spin; touch keeps normal page scrolling.
  const angleAt = (e: ReactPointerEvent) => {
    const rect = box.current!.getBoundingClientRect();
    return Math.atan2(e.clientY - rect.top - cy, e.clientX - rect.left - cx);
  };
  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || e.button !== 0) return;
    box.current?.setPointerCapture(e.pointerId);
    const a = angleAt(e);
    sim.current.drag = { a, p: sim.current.p, lastA: a, lastT: performance.now() };
    sim.current.vel = 0;
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = sim.current.drag;
    if (!d) return;
    const a = angleAt(e);
    let delta = a - d.lastA;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    const now = performance.now();
    sim.current.vel = sim.current.vel * 0.5 + (delta / Math.max(0.001, (now - d.lastT) / 1000)) * 0.5;
    sim.current.p += delta;
    d.lastA = a;
    d.lastT = now;
  };
  const onUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = sim.current.drag;
    if (!d) return;
    box.current?.releasePointerCapture(e.pointerId);
    if (performance.now() - d.lastT > 80) sim.current.vel = 0;
    sim.current.vel = Math.max(-6, Math.min(6, sim.current.vel));
    sim.current.drag = null;
  };

  const shown = active !== null ? disciplines[active] : null;
  const shownGroup = shown ? groups.find((g) => g.id === shown.group) : null;

  return (
    <div
      ref={box}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      className="relative isolate h-[min(128vw,560px)] overflow-hidden sm:h-[clamp(500px,78vh,780px)] rounded-[2rem] border border-line bg-raised/40 [@media(hover:hover)_and_(pointer:fine)]:cursor-grab [@media(hover:hover)_and_(pointer:fine)]:active:cursor-grabbing"
    >
      {size.w > 0 && (
        <svg aria-hidden className="pointer-events-none absolute inset-0 -z-10 h-full w-full" viewBox={`0 0 ${size.w} ${size.h}`}>
          <defs>
            <radialGradient id="spiral-fade" gradientUnits="userSpaceOnUse" cx={cx} cy={cy} r={Math.max(size.w, size.h) * 0.6}>
              <stop offset="0" stopColor="rgb(var(--accent))" stopOpacity="0.05" />
              <stop offset="0.35" stopColor="rgb(var(--accent))" stopOpacity="0.45" />
              <stop offset="1" stopColor="rgb(var(--accent))" stopOpacity="0.25" />
            </radialGradient>
            <radialGradient id="spiral-core" gradientUnits="userSpaceOnUse" cx={cx} cy={cy} r="90">
              <stop offset="0" stopColor="rgb(var(--brass))" stopOpacity="0.55" />
              <stop offset="1" stopColor="rgb(var(--brass))" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx={cx} cy={cy} r="90" fill="url(#spiral-core)" />
          <path d={arm(Math.PI)} fill="none" className="stroke-brass/15" strokeWidth="1" />
          <path d={arm(0)} fill="none" stroke="url(#spiral-fade)" strokeWidth="1.4" />
          {/* Dashes flowing outward along the spiral */}
          <path d={arm(0)} fill="none" stroke="url(#spiral-fade)" strokeWidth="3" strokeLinecap="round" className="spiral-flow" />
          <circle cx={cx} cy={cy} r="4" className="spiral-core fill-brass" />
        </svg>
      )}

      {disciplines.map((d, i) => (
        <button
          key={d.name.en}
          ref={(el) => (els.current[i] = el)}
          onPointerEnter={(e) => {
            if (e.pointerType === 'touch') return;
            sim.current.paused = true;
            setActive(i);
          }}
          onPointerLeave={() => {
            sim.current.paused = false;
          }}
          onPointerDown={(e) => {
            if (e.pointerType !== 'touch') return;
            setActive(i);
            sim.current.pauseUntil = performance.now() + 2500;
          }}
          onFocus={() => {
            sim.current.paused = true;
            setActive(i);
          }}
          onBlur={() => {
            sim.current.paused = false;
          }}
          className={`spiral-item absolute left-0 top-0 flex max-w-[11.5rem] items-center gap-2 rounded-full border bg-bg/85 px-3 py-1.5 text-left text-[13px] leading-snug text-fg opacity-0 shadow-lg shadow-black/10 backdrop-blur-sm will-change-transform sm:max-w-[17rem] sm:px-3.5 sm:text-[15px] ${
            active === i ? 'border-fg/40' : 'border-line'
          }`}
        >
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: GROUP_COLOR[d.group] }} />
          {d.name[lang]}
        </button>
      ))}

      {/* What is being pointed at (or a hint) */}
      <div aria-live="polite" className="pointer-events-none absolute bottom-4 left-4 right-4 z-[2000] sm:bottom-6 sm:left-6 sm:right-auto sm:max-w-sm">
        <div className="rounded-2xl border border-line bg-bg/85 px-4 py-3 backdrop-blur-md">
          {shown && shownGroup ? (
            <div key={shown.name.en} className="pop-in">
              <p className="flex items-center gap-2 text-sm text-muted">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: GROUP_COLOR[shown.group] }} />
                {shownGroup.name[lang]}
              </p>
              <p className="mt-1 font-serif text-lg leading-snug text-fg">{shown.name[lang]}</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-accent">
                <CircleCheck className="h-4 w-4" />
                {t.passed}
              </p>
            </div>
          ) : (
            <p className="text-sm text-muted">
              <span className="hidden [@media(hover:hover)_and_(pointer:fine)]:inline">{t.hint}</span>
              <span className="[@media(hover:hover)_and_(pointer:fine)]:hidden">{t.hintTouch}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function DisciplinesPage() {
  const { lang } = useApp();
  const t = disciplinesText[lang];
  const [filter, setFilter] = useState<GroupId | 'all'>('all');
  const countOf = (id: GroupId) => disciplines.filter((d) => d.group === id).length;

  const choose = (next: GroupId | 'all') => {
    if (next !== filter) transition('filter', () => setFilter(next));
  };

  const options: { id: GroupId | 'all'; label: string; count: number; icon?: LucideIcon }[] = [
    { id: 'all', label: t.all, count: disciplines.length },
    ...groups.map((g) => ({ id: g.id, label: g.name[lang], count: countOf(g.id), icon: g.icon })),
  ];

  return (
    <div className="page pb-24 sm:pb-32">
      <PageIntro title={t.title} intro={t.intro} />

      <div role="tablist" aria-label={t.title} className="mb-8 flex flex-wrap gap-1">
        {options.map((o) => {
          const activeTab = filter === o.id;
          return (
            <button
              key={o.id}
              role="tab"
              aria-selected={activeTab}
              onClick={() => choose(o.id)}
              className={`relative inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm transition-colors duration-200 ${
                activeTab ? 'text-on-accent' : 'text-muted hover:bg-fg/[0.05] hover:text-fg'
              }`}
            >
              {activeTab && <span aria-hidden className="vt-filter-pill absolute inset-0 rounded-full bg-accent" />}
              {o.id !== 'all' && (
                <span
                  className="relative h-2.5 w-2.5 rounded-full ring-2 ring-bg/40"
                  style={{ background: GROUP_COLOR[o.id as GroupId] }}
                />
              )}
              <span className="relative">{o.label}</span>
              <span className={`relative tabular-nums ${activeTab ? 'text-on-accent/70' : 'text-muted/70'}`}>{o.count}</span>
            </button>
          );
        })}
      </div>

      <Spiral filter={filter} lang={lang} t={t} />

      {/* The same list for screen readers, grouped by area. */}
      <div className="sr-only">
        {groups.map((g) => (
          <section key={g.id}>
            <h2>{g.name[lang]}</h2>
            <ul>
              {disciplines
                .filter((d) => d.group === g.id)
                .map((d) => (
                  <li key={d.name.en}>
                    {d.name[lang]} — {t.passed}
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
