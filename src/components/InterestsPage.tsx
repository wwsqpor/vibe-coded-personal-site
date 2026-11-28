import { useState } from 'react';
import { Atom, BookOpen, Compass, FlaskConical, Heart, Sigma, Sparkles, type LucideIcon } from 'lucide-react';
import { useApp } from '@/state/AppContext';
import type { Lang } from '@/i18n';
import { PageIntro } from '@/components/ui';
import FluidIntro from '@/components/FluidIntro';
import PhysicsShow from '@/components/PhysicsShow';

/* ─────────────────────────────────────────────────────────────────────────────
 *  INTERESTS
 *  `loves`    — things I like.
 *  `toLearn`  — things I wish to learn.
 *  Each item has an icon (from lucide-react) and a title + text in all five
 *  languages. Add or remove entries freely; the page adapts automatically.
 * ───────────────────────────────────────────────────────────────────────────── */

type Show = 'chemistry' | 'physics';
/** `plays`: the icon becomes a shining button that starts that animation. */
type Item = { icon: LucideIcon; title: Record<Lang, string>; text: Record<Lang, string>; plays?: Show };

const loves: Item[] = [
  {
    icon: Sigma,
    title: { en: 'Mathematics', ru: 'Математика', kk: 'Математика', it: 'Matematica', cs: 'Matematika' },
    text: {
      en: 'I enjoy the elegance of mathematics — solving problems, finding patterns and seeing how a clear proof makes everything fall into place.',
      ru: 'Мне нравится красота математики — решать задачи, находить закономерности и видеть, как ясное доказательство всё расставляет по местам.',
      kk: 'Математиканың әсемдігі маған ұнайды — есептер шығару, заңдылықтарды табу және айқын дәлелдеудің бәрін өз орнына қоятынын көру.',
      it: 'Amo l’eleganza della matematica: risolvere problemi, scoprire schemi e vedere come una dimostrazione chiara rimette tutto al suo posto.',
      cs: 'Baví mě elegance matematiky — řešit úlohy, hledat zákonitosti a sledovat, jak jasný důkaz dá všemu smysl.',
    },
  },
  {
    icon: BookOpen,
    title: { en: 'Reading books', ru: 'Чтение книг', kk: 'Кітап оқу', it: 'Leggere libri', cs: 'Čtení knih' },
    text: {
      en: 'Books are my way to rest and to grow. Reading opens up new worlds, new ideas and new ways of thinking.',
      ru: 'Книги — мой способ отдохнуть и развиваться. Чтение открывает новые миры, новые идеи и новые способы мышления.',
      kk: 'Кітаптар — демалудың әрі дамудың жолы. Оқу жаңа әлемдерді, жаңа идеяларды және жаңа ойлау тәсілдерін ашады.',
      it: 'I libri sono il mio modo per riposare e crescere. La lettura apre nuovi mondi, nuove idee e nuovi modi di pensare.',
      cs: 'Knihy jsou můj způsob, jak si odpočinout i růst. Čtení otevírá nové světy, nové myšlenky a nové způsoby uvažování.',
    },
  },
];

const toLearn: Item[] = [
  {
    icon: Atom,
    plays: 'physics',
    title: { en: 'Physics', ru: 'Физика', kk: 'Физика', it: 'Fisica', cs: 'Fyzika' },
    text: {
      en: 'I want to understand the laws that govern the universe — from motion and energy to the very nature of matter.',
      ru: 'Хочу понять законы, по которым устроена Вселенная, — от движения и энергии до самой природы материи.',
      kk: 'Әлемді басқаратын заңдарды түсінгім келеді — қозғалыс пен энергиядан бастап материяның табиғатына дейін.',
      it: 'Voglio capire le leggi che governano l’universo, dal moto e dall’energia fino alla natura stessa della materia.',
      cs: 'Chci porozumět zákonům, kterými se řídí vesmír — od pohybu a energie až po samotnou podstatu hmoty.',
    },
  },
  {
    icon: FlaskConical,
    plays: 'chemistry',
    title: { en: 'Chemistry', ru: 'Химия', kk: 'Химия', it: 'Chimica', cs: 'Chemie' },
    text: {
      en: 'I am curious about what everything is made of and how substances interact and transform into one another.',
      ru: 'Мне интересно, из чего всё состоит и как вещества взаимодействуют и превращаются друг в друга.',
      kk: 'Бәрі неден тұратыны және заттардың бір-бірімен қалай әрекеттесіп, бір-біріне айналатыны маған қызық.',
      it: 'Sono curioso di sapere di cosa è fatto tutto e come le sostanze interagiscono e si trasformano l’una nell’altra.',
      cs: 'Zajímá mě, z čeho se vše skládá a jak na sebe látky působí a přeměňují se jedna v druhou.',
    },
  },
];

export const interestsText = {
  en: {
    nav: 'Interests',
    title: 'My interests',
    intro: 'What I enjoy beyond code — and what I want to explore next.',
    lovesTitle: 'Things I love',
    lovesText: 'The passions that keep me curious every day.',
    lovesTag: 'Passion',
    learnTitle: 'Things I want to learn',
    learnText: 'Areas I am planning to explore next.',
    learnTag: 'Learning goal',
    skip: 'Skip',
    playChemistry: 'Play the chemistry animation',
    playPhysics: 'Play the physics animation',
  },
  ru: {
    nav: 'Интересы',
    title: 'Мои интересы',
    intro: 'Чем я увлекаюсь помимо программирования — и что хочу изучить дальше.',
    lovesTitle: 'Что я люблю',
    lovesText: 'Увлечения, которые каждый день поддерживают моё любопытство.',
    lovesTag: 'Увлечение',
    learnTitle: 'Что я хочу изучить',
    learnText: 'Области, которые я планирую освоить дальше.',
    learnTag: 'Хочу изучить',
    skip: 'Пропустить',
    playChemistry: 'Запустить химическую анимацию',
    playPhysics: 'Запустить физическую анимацию',
  },
  kk: {
    nav: 'Қызығушылықтар',
    title: 'Менің қызығушылықтарым',
    intro: 'Бағдарламалаудан тыс немен әуестенетінім — және әрі қарай нені үйренгім келетіні.',
    lovesTitle: 'Ұнататын нәрселерім',
    lovesText: 'Күн сайын қызығушылығымды оятатын әуестіктерім.',
    lovesTag: 'Әуестік',
    learnTitle: 'Үйренгім келетін нәрселер',
    learnText: 'Алдағы уақытта меңгеруді жоспарлап отырған салалар.',
    learnTag: 'Үйренгім келеді',
    skip: 'Өткізіп жіберу',
    playChemistry: 'Химия анимациясын іске қосу',
    playPhysics: 'Физика анимациясын іске қосу',
  },
  it: {
    nav: 'Interessi',
    title: 'I miei interessi',
    intro: 'Cosa mi appassiona oltre al codice e cosa voglio esplorare in futuro.',
    lovesTitle: 'Cosa amo',
    lovesText: 'Le passioni che alimentano la mia curiosità ogni giorno.',
    lovesTag: 'Passione',
    learnTitle: 'Cosa voglio imparare',
    learnText: 'Gli ambiti che ho in programma di esplorare.',
    learnTag: 'Da imparare',
    skip: 'Salta',
    playChemistry: 'Avvia l\u2019animazione di chimica',
    playPhysics: 'Avvia l\u2019animazione di fisica',
  },
  cs: {
    nav: 'Zájmy',
    title: 'Moje zájmy',
    intro: 'Čemu se věnuji mimo programování — a co chci prozkoumat dál.',
    lovesTitle: 'Co mám rád',
    lovesText: 'Koníčky, které každý den živí mou zvědavost.',
    lovesTag: 'Koníček',
    learnTitle: 'Co se chci naučit',
    learnText: 'Oblasti, které plánuji prozkoumat.',
    learnTag: 'Chci se naučit',
    skip: 'Přeskočit',
    playChemistry: 'Spustit chemickou animaci',
    playPhysics: 'Spustit fyzikální animaci',
  },
} satisfies Record<Lang, Record<string, string>>;

function Column({
  icon: Icon,
  title,
  text,
  items,
  lang,
  variant,
  tag,
  onPlay,
  playing,
  playLabels,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  items: Item[];
  lang: Lang;
  variant: 'love' | 'learn';
  tag: string;
  onPlay?: (show: Show) => void;
  playing?: boolean;
  playLabels?: Record<Show, string>;
}) {
  return (
    <section>
      <div className="flex items-center gap-3 border-b border-line pb-4">
        <Icon className={`h-5 w-5 ${variant === 'love' ? 'text-accent' : 'text-brass'}`} />
        <h2 className="text-2xl font-medium tracking-[-0.015em] sm:text-[1.9rem]">{title}</h2>
      </div>
      <p className="mt-4 text-muted">{text}</p>

      <ul className="mt-10 space-y-12">
        {items.map((item) => (
          <li key={item.title.en} className="flex gap-5">
            {variant === 'love' ? (
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-accent text-on-accent">
                <item.icon className="h-6 w-6" />
              </span>
            ) : item.plays && onPlay ? (
              <span className="relative h-14 w-14 shrink-0">
                <button
                  onClick={() => item.plays && onPlay(item.plays)}
                  disabled={playing}
                  aria-label={playLabels?.[item.plays]}
                  title={playLabels?.[item.plays]}
                  className="shine-btn flex h-14 w-14 items-center justify-center rounded-2xl border border-brass/70 bg-brass/10 text-brass transition-transform duration-200 hover:scale-[1.07] active:scale-95 disabled:cursor-default disabled:hover:scale-100"
                >
                  <item.icon className="relative h-6 w-6" />
                </button>
                <Sparkles aria-hidden className="twinkle pointer-events-none absolute -right-2 -top-2 h-4 w-4 text-brass" />
              </span>
            ) : (
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-dashed border-brass/60 text-brass">
                <item.icon className="h-6 w-6" />
              </span>
            )}
            <div>
              <h3 className="text-[1.75rem] font-medium leading-tight tracking-[-0.02em]">{item.title[lang]}</h3>
              {variant === 'learn' && (
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm text-brass">
                  <Sparkles className="h-3.5 w-3.5" />
                  {tag}
                </p>
              )}
              <p className="mt-2.5 text-[17px] leading-relaxed text-muted">{item.text[lang]}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function InterestsPage() {
  const { lang } = useApp();
  const t = interestsText[lang];
  // Each animation plays only when its shining icon (Chemistry / Physics) is pressed.
  const [show, setShow] = useState<Show | null>(null);
  const [runId, setRunId] = useState(0);
  const play = (next: Show) => {
    setRunId((n) => n + 1);
    setShow(next);
  };
  const stop = () => setShow(null);

  return (
    <div className="page pb-24 sm:pb-32">
      {show === 'chemistry' && <FluidIntro key={runId} skipLabel={t.skip} onDone={stop} />}
      {show === 'physics' && <PhysicsShow key={runId} skipLabel={t.skip} onDone={stop} />}
      <PageIntro title={t.title} intro={t.intro} />
      <div className="grid gap-20 md:grid-cols-2 md:gap-16">
        <Column icon={Heart} title={t.lovesTitle} text={t.lovesText} items={loves} lang={lang} variant="love" tag={t.lovesTag} />
        <Column
          icon={Compass}
          title={t.learnTitle}
          text={t.learnText}
          items={toLearn}
          lang={lang}
          variant="learn"
          tag={t.learnTag}
          onPlay={play}
          playing={show !== null}
          playLabels={{ chemistry: t.playChemistry, physics: t.playPhysics }}
        />
      </div>
    </div>
  );
}
