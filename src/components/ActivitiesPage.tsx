import { Binary, Brain, Cpu, Sigma, Sparkles, type LucideIcon } from 'lucide-react';
import { useApp } from '@/state/AppContext';
import type { Lang } from '@/i18n';
import { PageIntro } from '@/components/ui';
import LogicRain from '@/components/LogicRain';

/* ─────────────────────────────────────────────────────────────────────────────
 *  EXTRACURRICULAR ACTIVITIES
 *  Each activity has a name, a description and a few "why it matters" points,
 *  all in five languages. Add more entries to `activities` to show more.
 * ───────────────────────────────────────────────────────────────────────────── */

type T = Record<Lang, string>;
type Activity = {
  icon: LucideIcon;
  name: T;
  text: T;
  points: { icon: LucideIcon; title: T; text: T }[];
};

const activities: Activity[] = [
  {
    icon: Binary,
    name: {
      en: 'Mathematical logic',
      ru: 'Математическая логика',
      kk: 'Математикалық логика',
      it: 'Logica matematica',
      cs: 'Matematická logika',
    },
    text: {
      en: 'Outside of my regular classes I dive into mathematical logic — the study of formal reasoning, proofs and the foundations on which mathematics and computer science are built.',
      ru: 'Помимо основных занятий я углубляюсь в математическую логику — науку о формальных рассуждениях, доказательствах и основаниях, на которых построены математика и информатика.',
      kk: 'Негізгі сабақтардан бөлек математикалық логиканы тереңдете зерттеймін — бұл формалды пайымдау, дәлелдеулер және математика мен информатика құрылған негіздер туралы ғылым.',
      it: 'Al di fuori delle lezioni approfondisco la logica matematica: lo studio del ragionamento formale, delle dimostrazioni e dei fondamenti su cui si basano la matematica e l’informatica.',
      cs: 'Mimo běžnou výuku se věnuji matematické logice — studiu formálního uvažování, důkazů a základů, na kterých stojí matematika i informatika.',
    },
    points: [
      {
        icon: Brain,
        title: {
          en: 'Precise thinking',
          ru: 'Точное мышление',
          kk: 'Нақты ойлау',
          it: 'Pensiero rigoroso',
          cs: 'Přesné myšlení',
        },
        text: {
          en: 'Logic trains me to reason step by step and to back every claim with a proof.',
          ru: 'Логика учит рассуждать шаг за шагом и подкреплять каждое утверждение доказательством.',
          kk: 'Логика қадам-қадаммен пайымдауға және әр тұжырымды дәлелмен бекітуге үйретеді.',
          it: 'La logica mi insegna a ragionare passo dopo passo e a sostenere ogni affermazione con una dimostrazione.',
          cs: 'Logika mě učí uvažovat krok za krokem a každé tvrzení podložit důkazem.',
        },
      },
      {
        icon: Cpu,
        title: {
          en: 'Roots of computer science',
          ru: 'Корни информатики',
          kk: 'Информатиканың тамыры',
          it: 'Le radici dell’informatica',
          cs: 'Kořeny informatiky',
        },
        text: {
          en: 'Algorithms, programming languages and program verification all grow out of formal logic.',
          ru: 'Алгоритмы, языки программирования и верификация программ вырастают из формальной логики.',
          kk: 'Алгоритмдер, бағдарламалау тілдері және бағдарламаларды тексеру формалды логикадан бастау алады.',
          it: 'Algoritmi, linguaggi di programmazione e verifica del software nascono dalla logica formale.',
          cs: 'Algoritmy, programovací jazyky i ověřování programů vycházejí z formální logiky.',
        },
      },
      {
        icon: Sigma,
        title: {
          en: 'A bridge to mathematics',
          ru: 'Мост к математике',
          kk: 'Математикаға көпір',
          it: 'Un ponte verso la matematica',
          cs: 'Most k matematice',
        },
        text: {
          en: 'It connects naturally with my love for mathematics and my plans to study it more deeply.',
          ru: 'Она естественно связана с моей любовью к математике и планами изучать её глубже.',
          kk: 'Ол менің математикаға деген сүйіспеншілігіммен және оны тереңірек оқу жоспарларыммен табиғи түрде байланысты.',
          it: 'Si collega in modo naturale alla mia passione per la matematica e al mio piano di studiarla più a fondo.',
          cs: 'Přirozeně navazuje na mou lásku k matematice a plány studovat ji hlouběji.',
        },
      },
    ],
  },
];

export const activitiesText = {
  en: {
    nav: 'Activities',
    title: 'Extracurricular activities',
    intro: 'What I do beyond the regular curriculum to sharpen my thinking.',
    tag: 'Beyond the curriculum',
    why: 'Why it matters to me',
  },
  ru: {
    nav: 'Внеучебное',
    title: 'Внеучебная деятельность',
    intro: 'Чем я занимаюсь помимо основной учебной программы, чтобы оттачивать мышление.',
    tag: 'Вне программы',
    why: 'Почему это важно для меня',
  },
  kk: {
    nav: 'Сабақтан тыс',
    title: 'Сабақтан тыс іс-шаралар',
    intro: 'Ойлау қабілетімді шыңдау үшін негізгі оқу бағдарламасынан тыс немен айналысатыным.',
    tag: 'Бағдарламадан тыс',
    why: 'Мен үшін неге маңызды',
  },
  it: {
    nav: 'Attività',
    title: 'Attività extracurricolari',
    intro: 'Cosa faccio oltre al programma di studi per affinare il mio modo di pensare.',
    tag: 'Oltre il programma',
    why: 'Perché è importante per me',
  },
  cs: {
    nav: 'Aktivity',
    title: 'Mimoškolní aktivity',
    intro: 'Čemu se věnuji nad rámec běžné výuky, abych si tříbil myšlení.',
    tag: 'Nad rámec výuky',
    why: 'Proč je to pro mě důležité',
  },
} satisfies Record<Lang, Record<string, string>>;

export default function ActivitiesPage() {
  const { lang } = useApp();
  const t = activitiesText[lang];
  const glass = 'border border-accent/15 bg-bg/90 backdrop-blur-sm';

  return (
    <div className="page pb-24 sm:pb-32">
      <LogicRain />
      {/* A soft dark halo keeps the title readable over the rain. */}
      <div className="backdrop-halo [&_h1]:[text-shadow:0_2px_24px_rgb(var(--bg)),0_0_3px_rgb(var(--bg))] [&_p]:[text-shadow:0_1px_12px_rgb(var(--bg)),0_0_2px_rgb(var(--bg))]">
        <PageIntro title={t.title} intro={t.intro} />
      </div>

      <div className="space-y-12">
        {activities.map((a) => (
          <article key={a.name.en}>
            <div className={`relative overflow-hidden rounded-[2rem] px-7 py-10 shadow-[0_30px_90px_-30px_rgba(0,0,0,0.9)] sm:px-12 sm:py-14 ${glass}`}>
              {/* Thin glowing line along the top edge, like a lit screen. */}
              <div aria-hidden className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-accent/60 to-transparent" />
              <div className="max-w-2xl">
                <p className="inline-flex items-center gap-2 text-sm text-brass">
                  <Sparkles className="h-4 w-4" />
                  {t.tag}
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-4">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-accent text-on-accent shadow-[0_0_30px_-4px_rgb(var(--accent)/0.6)]">
                    <a.icon className="h-7 w-7" />
                  </span>
                  <h2 className="text-[clamp(1.9rem,7.5vw,3rem)] font-medium leading-tight tracking-[-0.025em]">{a.name[lang]}</h2>
                </div>
                <p className="mt-6 text-lg leading-[1.75] text-fg/85">{a.text[lang]}</p>
              </div>
            </div>

            <h3 className="backdrop-halo mt-16 inline-block text-2xl font-medium tracking-[-0.01em] [text-shadow:0_2px_18px_rgb(var(--bg)),0_0_3px_rgb(var(--bg))]">
              {t.why}
            </h3>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {a.points.map((p) => (
                <div key={p.title.en} className={`rounded-3xl p-6 sm:p-7 ${glass}`}>
                  <p.icon className="h-5 w-5 text-accent" />
                  <p className="mt-4 font-serif text-xl font-medium tracking-[-0.01em] text-fg">{p.title[lang]}</p>
                  <p className="mt-2 leading-relaxed text-muted">{p.text[lang]}</p>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
