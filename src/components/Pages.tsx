import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowDown, Award, BadgeCheck, Code2, GraduationCap, MapPin, School, Target, Trophy, User, Users } from 'lucide-react';
import { useSiteText, type SiteText } from '@/site/text';
import { PageIntro, SectionTitle } from '@/components/ui';
import StarBurst from '@/components/StarBurst';
import GalaxyBackdrop from '@/components/GalaxyBackdrop';
import CloudField from '@/components/CloudField';
import { prefersReducedMotion } from '@/lib/transition';

/* ── Hero plot ───────────────────────────────────────────────────────────────
   A rising curve with small oscillations ("growth with ups and downs"),
   drawn on graph paper behind the name. It never stops moving: a gentle wave
   travels along it and the dots ride the wave's crests, climbing the curve. */
const W = 1200;
const H = 560;
const WAVE = 40; // wavelength factor of the small oscillations
const SPEED = 1.1; // how fast the wave travels (radians per second)
// Flat and low under the text, then rising on the right (a logistic "S"), plus a travelling wave.
const f = (x: number, t: number) =>
  478 - 350 / (1 + Math.exp(-(x - 880) / 100)) - (12 + 3 * Math.sin(t * 0.6)) * Math.sin(x / WAVE - t * SPEED);
const samples = Array.from({ length: W / 6 + 1 }, (_, i) => i * 6);
const pathAt = (t: number) => samples.map((x, i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${f(x, t).toFixed(1)}`).join(' ');
// Crest k sits where sin(x/WAVE - t*SPEED) = 1; keyed by k so each dot keeps its identity as it travels.
const crestsAt = (t: number) => {
  const out: { k: number; x: number }[] = [];
  const period = 2 * Math.PI * WAVE;
  const first = Math.floor((-20 - WAVE * (Math.PI / 2 + t * SPEED)) / period);
  for (let k = first; ; k++) {
    const x = WAVE * (Math.PI / 2 + 2 * Math.PI * k + t * SPEED);
    if (x > W + 20) break;
    if (x >= -20) out.push({ k, x });
  }
  return out;
};

function HeroPlot() {
  const svgRef = useRef<SVGSVGElement>(null);
  const [t, setT] = useState(0);
  // Each dot's pop-in delay, fixed when it first appears: dots present at the start
  // pop in as the line draws; later ones appear right away.
  const delays = useRef(new Map<number, string>());
  const delayFor = (k: number, x: number) => {
    if (!delays.current.has(k)) delays.current.set(k, t < 0.1 ? `${0.25 + (x / W) * 2.4}s` : '0s');
    return delays.current.get(k);
  };

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let raf = 0;
    let visible = true;
    const start = performance.now();
    const loop = (now: number) => {
      setT((now - start) / 1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    // Pause while the hero is scrolled out of view.
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !visible) raf = requestAnimationFrame(loop);
      if (!e.isIntersecting) cancelAnimationFrame(raf);
      visible = e.isIntersecting;
    });
    if (svgRef.current) io.observe(svgRef.current);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, []);

  return (
    <svg
      ref={svgRef}
      aria-hidden
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMaxYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <g className="stroke-fg/20" strokeWidth="1" fill="none">
        <path d={`M48 ${H - 60} H${W - 40}`} />
        <path d={`M72 ${H - 36} V60`} />
        <path d={`M${W - 52} ${H - 66} l12 6 l-12 6`} />
        <path d={`M66 72 l6 -12 l6 12`} />
      </g>
      <path
        d={pathAt(t)}
        pathLength={1}
        fill="none"
        strokeWidth="2.25"
        strokeLinecap="round"
        className="plot-line stroke-brass/70"
      />
      {crestsAt(t).map(({ k, x }) => (
        <g
          key={k}
          className="plot-point"
          style={{ ['--delay' as string]: delayFor(k, x) }}
        >
          <circle cx={x} cy={f(x, t)} r="9" className="fill-brass/15" />
          <circle cx={x} cy={f(x, t)} r="3.5" className="fill-brass" />
        </g>
      ))}
    </svg>
  );
}

/* ── Falling name ───────────────────────────────────────────────────────────
   When the page opens, the letters of the name drop in from above one after
   another and land with a small squash and bounce. It plays only on entering
   the page (not when the language or theme changes later). */
const LETTER_STAGGER = 85; // ms between letters
const FALL_TIME = 1400; // ms for one letter

function FallingName({ text }: { text: string }) {
  const [play, setPlay] = useState(() => !prefersReducedMotion());

  useEffect(() => {
    if (!play) return;
    const id = window.setTimeout(() => setPlay(false), 200 + Array.from(text).length * LETTER_STAGGER + FALL_TIME);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      {Array.from(text).map((ch, i) => (
        <span
          key={`${i}-${ch}`}
          aria-hidden
          className={`inline-block ${play ? 'letter-fall' : ''}`}
          style={
            {
              '--i': i,
              '--r': `${((i * 37) % 17) - 8}deg`,
              '--stagger': `${LETTER_STAGGER}ms`,
              '--fall': `${FALL_TIME}ms`,
            } as CSSProperties
          }
        >
          {ch}
        </span>
      ))}
    </>
  );
}

const goalIcons = [Target, Code2, Users, GraduationCap];

export default function AboutPage({ onSeeAchievements }: { onSeeAchievements: () => void }) {
  const t = useSiteText();
  const [photoOk, setPhotoOk] = useState(true);

  const facts = [
    { icon: MapPin, label: t.factLocationLabel, value: t.factLocation, note: t.factLocationNote },
    { icon: Code2, label: t.factJobLabel, value: t.factJob, note: t.factJobNote },
    { icon: School, label: t.factSchoolLabel, value: t.factSchool, note: t.factSchoolNote },
    { icon: GraduationCap, label: t.factUniversityLabel, value: t.factUniversity, note: t.factUniversityNote },
  ];

  return (
    <>
      {/* Hero */}
      <section className="relative isolate">
        <div
          aria-hidden
          className="graph-paper absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_75%_80%_at_50%_40%,black_35%,transparent_80%)]"
        />
        <div className="absolute inset-x-0 top-0 -z-10 h-[270px] [mask-image:linear-gradient(to_bottom,black_70%,transparent)] md:inset-0 md:h-auto">
          <HeroPlot />
        </div>

        <div className="page grid items-center gap-12 pb-24 pt-20 sm:pb-32 sm:pt-28 md:grid-cols-[1fr_auto]">
          <div className="order-2 md:order-1">
            <p className="font-serif text-xl italic text-muted sm:text-2xl">{t.heroGreeting}</p>
            <h1
              aria-label={t.heroName}
              className="mt-1 text-[clamp(3.75rem,13vw,8.5rem)] font-medium leading-[0.95] tracking-[-0.035em]"
            >
              <FallingName text={t.heroName} />
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-relaxed text-fg/80 sm:text-xl">{t.heroTagline}</p>
            <div className="mt-10 flex flex-wrap gap-3">
              <button onClick={onSeeAchievements} className="btn-primary">
                <Trophy className="h-4 w-4" />
                {t.heroCta}
              </button>
              <a
                href="#about"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="btn-quiet"
              >
                <ArrowDown className="h-4 w-4" />
                {t.heroAbout}
              </a>
            </div>
          </div>

          <div className="order-1 md:order-2">
            <div className="relative h-36 w-36 sm:h-52 sm:w-52">
              <div className="absolute -inset-3 rounded-full border border-dashed border-brass/50" />
              <div className="relative h-full w-full overflow-hidden rounded-full bg-raised ring-1 ring-line">
                {photoOk ? (
                  <img
                    src="/photo.svg"
                    alt="Dmitriy"
                    className="h-full w-full object-cover"
                    onError={() => setPhotoOk(false)}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-accent">
                    <User className="h-16 w-16" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About */}
      <section id="about" className="page scroll-mt-20 pb-24 sm:pb-32">
        <div className="grid gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16">
          <h2 className="text-3xl font-medium tracking-[-0.015em] sm:text-[2.6rem] sm:leading-tight">{t.aboutTitle}</h2>
          <p className="text-lg leading-[1.75] text-fg/85">{t.aboutIntro}</p>
        </div>

        <dl className="mt-16 grid gap-x-16 sm:grid-cols-2">
          {facts.map((fact) => (
            <div key={fact.label} className="border-t border-line py-7">
              <dt className="flex items-center gap-2 text-sm text-muted">
                <fact.icon className="h-4 w-4 text-accent" />
                {fact.label}
              </dt>
              <dd className="mt-3 font-serif text-2xl font-medium leading-snug tracking-[-0.01em] text-fg">
                {fact.value}
              </dd>
              <dd className="mt-2 leading-relaxed text-muted">{fact.note}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Goals */}
      <section className="page pb-24 sm:pb-32">
        <SectionTitle>{t.goalsTitle}</SectionTitle>
        <ul className="grid gap-x-16 gap-y-10 sm:grid-cols-2">
          {t.goals.map((goal: SiteText['goals'][number], i: number) => {
            const Icon = goalIcons[i % goalIcons.length];
            return (
              <li key={goal.title} className="flex gap-5">
                <span className="glyph mt-1 h-10 w-10">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-xl font-medium tracking-[-0.01em]">{goal.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted">{goal.text}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}

const achievementIcons = [Trophy, Award, BadgeCheck, Users];

export function AchievementsPage() {
  const t = useSiteText();
  // Stars burst out every time the page opens (not with reduced motion).
  const [stars, setStars] = useState(() => !prefersReducedMotion());

  return (
    <div className="page pb-24 sm:pb-32">
      <GalaxyBackdrop />
      {stars && <StarBurst onDone={() => setStars(false)} />}
      <PageIntro title={t.achievementsTitle} intro={t.achievementsIntro} />

      {/* Each achievement is a cloud floating in space; drag them with the mouse. */}
      <CloudField>
        {t.achievements.map((item: SiteText['achievements'][number], i: number) => {
          const Icon = achievementIcons[i % achievementIcons.length];
          return (
            <div key={item.title}>
              <div className="flex items-center gap-3 text-sm text-muted">
                <span className="glyph h-9 w-9">
                  <Icon className="h-4 w-4" />
                </span>
                {item.tag}
              </div>
              <h2 className="mt-5 text-2xl font-medium leading-snug tracking-[-0.015em] sm:text-3xl">{item.title}</h2>
              <p className="mt-3 text-lg leading-relaxed text-fg/75">{item.text}</p>
            </div>
          );
        })}
      </CloudField>
    </div>
  );
}
