import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  BarChart3,
  CircleCheck,
  Coins,
  Hammer,
  Hand,
  Images,
  RefreshCw,
  RotateCcw,
  Sigma,
  SlidersHorizontal,
  Unplug,
  type LucideIcon,
} from 'lucide-react';
import { useApp } from '@/state/AppContext';
import type { Lang } from '@/i18n';
import { PageIntro } from '@/components/ui';
import { prefersReducedMotion } from '@/lib/transition';

/* ─────────────────────────────────────────────────────────────────────────────
 *  PROJECTS
 *  Each project is a poster on the wall. Pressing a poster tears it in two and
 *  shows the project card behind it. Every text is in five languages.
 *  `status`: 'built' | 'building' | 'planned'.
 * ───────────────────────────────────────────────────────────────────────────── */

type T = Record<Lang, string>;
type Status = 'built' | 'building' | 'planned';
type ProjectId = 'ocr' | 'reader' | 'formulas';

type Project = {
  id: ProjectId;
  status: Status;
  /** Slight angle the poster hangs at, in degrees. */
  tilt: number;
  name: T;
  lead: T;
  points: { icon: LucideIcon; title: T; text: T }[];
  poster: { kicker: T; headline: T; footer: T; stamp?: T };
};

const projects: Project[] = [
  {
    id: 'ocr',
    status: 'built',
    tilt: -1.6,
    name: {
      en: 'Image-to-text extractor',
      ru: 'Извлечение текста из изображений',
      kk: 'Суреттерден мәтін шығарғыш',
      it: 'Estrattore di testo dalle immagini',
      cs: 'Převod textu z obrázků',
    },
    lead: {
      en: 'A program that goes through a folder, finds every image in it, reads the text on each one and saves that text to .txt files.',
      ru: 'Программа, которая проходит по папке, находит в ней все изображения, распознаёт текст на каждом и сохраняет его в файлы .txt.',
      kk: 'Қалтаны аралап, ондағы барлық суретті табатын, әрқайсысындағы мәтінді танып, оны .txt файлдарына сақтайтын бағдарлама.',
      it: 'Un programma che scorre una cartella, trova tutte le immagini, ne legge il testo e lo salva in file .txt.',
      cs: 'Program, který projde složku, najde v ní všechny obrázky, rozpozná na nich text a uloží ho do souborů .txt.',
    },
    points: [
      {
        icon: Coins,
        title: {
          en: 'Saves AI tokens',
          ru: 'Экономит токены ИИ',
          kk: 'ЖИ токендерін үнемдейді',
          it: 'Risparmia token dell’IA',
          cs: 'Šetří tokeny AI',
        },
        text: {
          en: 'A text file costs an AI far fewer tokens than reading the same image, so the text can be reused cheaply.',
          ru: 'Текстовый файл обходится ИИ в гораздо меньшее число токенов, чем распознавание того же изображения, поэтому текст можно дёшево использовать снова.',
          kk: 'Мәтіндік файл ЖИ үшін сол суретті оқудан әлдеқайда аз токен жұмсайды, сондықтан мәтінді арзанға қайта қолдануға болады.',
          it: 'Per un’IA un file di testo costa molti meno token della lettura della stessa immagine, quindi il testo si riutilizza a basso costo.',
          cs: 'Textový soubor stojí AI mnohem méně tokenů než čtení stejného obrázku, takže text lze levně používat znovu.',
        },
      },
      {
        icon: Images,
        title: {
          en: 'No image limits',
          ru: 'Без лимитов на изображения',
          kk: 'Суреттерге шектеу жоқ',
          it: 'Nessun limite di immagini',
          cs: 'Žádné limity na obrázky',
        },
        text: {
          en: 'Some AI assistants only accept a limited number of images. Text files don’t count against that limit.',
          ru: 'Некоторые ИИ-ассистенты принимают лишь ограниченное число изображений. На текстовые файлы этот лимит не распространяется.',
          kk: 'Кейбір ЖИ көмекшілері суреттердің шектеулі санын ғана қабылдайды. Мәтіндік файлдарға бұл шектеу қолданылмайды.',
          it: 'Alcuni assistenti IA accettano solo un numero limitato di immagini. I file di testo non rientrano in quel limite.',
          cs: 'Někteří AI asistenti přijmou jen omezený počet obrázků. Na textové soubory se tento limit nevztahuje.',
        },
      },
      {
        icon: Unplug,
        title: {
          en: 'Independent of AI',
          ru: 'Без зависимости от ИИ',
          kk: 'ЖИ-ге тәуелсіз',
          it: 'Indipendente dall’IA',
          cs: 'Nezávislost na AI',
        },
        text: {
          en: 'The program reads the images itself, so I no longer depend on an AI to scan them for me.',
          ru: 'Программа сама распознаёт изображения, поэтому мне больше не нужно полагаться на ИИ.',
          kk: 'Суреттерді бағдарламаның өзі таниды, сондықтан енді ЖИ-ге тәуелді болмаймын.',
          it: 'Il programma legge le immagini da solo, così non dipendo più da un’IA per scansionarle.',
          cs: 'Program čte obrázky sám, takže už nejsem závislý na tom, aby je skenovala AI.',
        },
      },
    ],
    poster: {
      kicker: {
        en: 'A folder full of screenshots?',
        ru: 'Папка, полная скриншотов?',
        kk: 'Скриншоттарға толы қалта ма?',
        it: 'Una cartella piena di screenshot?',
        cs: 'Složka plná snímků obrazovky?',
      },
      headline: {
        en: 'Pictures in. Plain text out.',
        ru: 'Картинки на входе. Текст на выходе.',
        kk: 'Кірісте сурет. Шығыста мәтін.',
        it: 'Dentro immagini. Fuori testo.',
        cs: 'Dovnitř obrázky. Ven text.',
      },
      footer: {
        en: 'Fewer tokens. No image limits.',
        ru: 'Меньше токенов. Без лимитов на картинки.',
        kk: 'Токен аз. Суретке шектеу жоқ.',
        it: 'Meno token. Nessun limite di immagini.',
        cs: 'Méně tokenů. Žádné limity na obrázky.',
      },
    },
  },
  {
    id: 'reader',
    status: 'building',
    tilt: 1.2,
    name: {
      en: 'Digital book reading platform',
      ru: 'Платформа для чтения электронных книг',
      kk: 'Электрондық кітап оқу платформасы',
      it: 'Piattaforma per leggere libri digitali',
      cs: 'Platforma pro čtení digitálních knih',
    },
    lead: {
      en: 'A platform I am creating for reading digital books. Your place in every book stays the same on all your devices.',
      ru: 'Платформа для чтения электронных книг, которую я создаю. Место, где вы остановились, одинаково на всех ваших устройствах.',
      kk: 'Мен жасап жатқан электрондық кітап оқу платформасы. Кітаптағы тоқтаған жеріңіз барлық құрылғыларыңызда бірдей.',
      it: 'Una piattaforma che sto creando per leggere libri digitali. Il punto a cui sei arrivato è lo stesso su tutti i tuoi dispositivi.',
      cs: 'Platforma pro čtení digitálních knih, kterou vytvářím. Místo, kde jste skončili, je stejné na všech vašich zařízeních.',
    },
    points: [
      {
        icon: RefreshCw,
        title: {
          en: 'Progress synced across devices',
          ru: 'Синхронизация прогресса',
          kk: 'Прогресті синхрондау',
          it: 'Progressi sincronizzati',
          cs: 'Synchronizovaný postup',
        },
        text: {
          en: 'Close the book on your phone and open it on your laptop at the same page.',
          ru: 'Закройте книгу на телефоне и откройте её на ноутбуке на той же странице.',
          kk: 'Кітапты телефонда жауып, ноутбукта сол беттен ашыңыз.',
          it: 'Chiudi il libro sul telefono e riaprilo sul portatile alla stessa pagina.',
          cs: 'Zavřete knihu v telefonu a otevřete ji v notebooku na stejné stránce.',
        },
      },
      {
        icon: BarChart3,
        title: {
          en: 'Detailed statistics',
          ru: 'Подробная статистика',
          kk: 'Толық статистика',
          it: 'Statistiche dettagliate',
          cs: 'Podrobné statistiky',
        },
        text: {
          en: 'Plenty of statistics about your reading, so you can see how and how much you read.',
          ru: 'Много статистики о вашем чтении, чтобы видеть, как и сколько вы читаете.',
          kk: 'Қалай және қанша оқитыныңызды көру үшін оқуыңыз туралы көп статистика.',
          it: 'Tante statistiche sulla tua lettura, per vedere come e quanto leggi.',
          cs: 'Spousta statistik o vašem čtení, abyste viděli, jak a kolik čtete.',
        },
      },
      {
        icon: SlidersHorizontal,
        title: {
          en: 'Many ways to customize',
          ru: 'Гибкая настройка',
          kk: 'Икемді баптау',
          it: 'Tante personalizzazioni',
          cs: 'Mnoho možností nastavení',
        },
        text: {
          en: 'Different configurations, so reading looks and works the way you like.',
          ru: 'Разные конфигурации, чтобы чтение выглядело и работало так, как вам удобно.',
          kk: 'Оқу өзіңізге ұнайтындай көрініп, жұмыс істеуі үшін түрлі конфигурациялар.',
          it: 'Diverse configurazioni, perché la lettura abbia l’aspetto e il funzionamento che preferisci.',
          cs: 'Různé konfigurace, aby čtení vypadalo a fungovalo podle vás.',
        },
      },
    ],
    poster: {
      kicker: {
        en: 'For people who read on more than one screen',
        ru: 'Для тех, кто читает на разных экранах',
        kk: 'Бірнеше экраннан оқитындарға',
        it: 'Per chi legge su più di uno schermo',
        cs: 'Pro ty, kdo čtou na více obrazovkách',
      },
      headline: {
        en: 'Start on one device. Finish on another.',
        ru: 'Начните на одном. Закончите на другом.',
        kk: 'Бірінде бастаңыз. Басқасында аяқтаңыз.',
        it: 'Inizia su un dispositivo. Finisci su un altro.',
        cs: 'Začněte na jednom. Dočtěte na jiném.',
      },
      footer: {
        en: 'Synced progress, statistics, your own settings.',
        ru: 'Общий прогресс, статистика, свои настройки.',
        kk: 'Ортақ прогресс, статистика, өз баптауларыңыз.',
        it: 'Progressi sincronizzati, statistiche, impostazioni tue.',
        cs: 'Sdílený postup, statistiky, vlastní nastavení.',
      },
    },
  },
  {
    id: 'formulas',
    status: 'planned',
    tilt: -0.8,
    name: {
      en: 'Well-formed formula checker',
      ru: 'Проверка правильности формул',
      kk: 'Формулалардың дұрыстығын тексергіш',
      it: 'Verificatore di formule ben formate',
      cs: 'Kontrola správně utvořených formulí',
    },
    lead: {
      en: 'A tool I want to build that checks whether a logical formula is written correctly, based on what I have learned in mathematical logic.',
      ru: 'Инструмент, который я хочу создать: он проверяет, правильно ли записана логическая формула, и опирается на то, что я изучил в математической логике.',
      kk: 'Жасағым келетін құрал: ол логикалық формуланың дұрыс жазылғанын тексереді және математикалық логикадан білгеніме сүйенеді.',
      it: 'Uno strumento che voglio costruire per verificare se una formula logica è scritta correttamente, basato su ciò che ho imparato nella logica matematica.',
      cs: 'Nástroj, který chci postavit: ověří, zda je logická formule zapsaná správně, a vychází z toho, co jsem se naučil v matematické logice.',
    },
    points: [
      {
        icon: Sigma,
        title: {
          en: 'My own proof',
          ru: 'Моё собственное доказательство',
          kk: 'Өз дәлелдеуім',
          it: 'Una mia dimostrazione',
          cs: 'Můj vlastní důkaz',
        },
        text: {
          en: 'I proved that every correctly written formula has an invariant: a property that always holds for well-formed formulas.',
          ru: 'Я доказал, что у каждой правильно записанной формулы есть инвариант — свойство, которое всегда выполняется для правильных формул.',
          kk: 'Әр дұрыс жазылған формуланың инварианты бар екенін дәлелдедім — бұл дұрыс формулалар үшін әрқашан орындалатын қасиет.',
          it: 'Ho dimostrato che ogni formula scritta correttamente ha un invariante: una proprietà che vale sempre per le formule ben formate.',
          cs: 'Dokázal jsem, že každá správně zapsaná formule má invariant — vlastnost, která pro správně utvořené formule vždy platí.',
        },
      },
      {
        icon: CircleCheck,
        title: {
          en: 'What classical checkers use',
          ru: 'Основа классических проверок',
          kk: 'Классикалық тексергіштердің негізі',
          it: 'La base dei verificatori classici',
          cs: 'Základ klasických kontrol',
        },
        text: {
          en: 'The same invariant is what classical formula checkers rely on.',
          ru: 'Именно на этом инварианте основаны классические программы проверки формул.',
          kk: 'Классикалық формула тексергіштері дәл осы инвариантқа сүйенеді.',
          it: 'È proprio su questo invariante che si basano i verificatori di formule classici.',
          cs: 'Právě na tomto invariantu stojí klasické programy pro kontrolu formulí.',
        },
      },
      {
        icon: Hammer,
        title: {
          en: 'Building my own',
          ru: 'Своя программа',
          kk: 'Өз бағдарламам',
          it: 'Un verificatore mio',
          cs: 'Vlastní nástroj',
        },
        text: {
          en: 'I want to turn this result into a checker of my own.',
          ru: 'Я хочу превратить этот результат в собственную программу проверки.',
          kk: 'Осы нәтижені өз тексергішіме айналдырғым келеді.',
          it: 'Voglio trasformare questo risultato in un verificatore tutto mio.',
          cs: 'Chci z tohoto výsledku udělat vlastní kontrolu formulí.',
        },
      },
    ],
    poster: {
      kicker: {
        en: 'From mathematical logic',
        ru: 'Из математической логики',
        kk: 'Математикалық логикадан',
        it: 'Dalla logica matematica',
        cs: 'Z matematické logiky',
      },
      headline: {
        en: 'Is this formula written correctly?',
        ru: 'Эта формула записана верно?',
        kk: 'Бұл формула дұрыс жазылған ба?',
        it: 'Questa formula è scritta bene?',
        cs: 'Je tahle formule zapsaná správně?',
      },
      footer: {
        en: 'Every correct formula keeps an invariant.',
        ru: 'У каждой верной формулы есть инвариант.',
        kk: 'Әр дұрыс формуланың инварианты бар.',
        it: 'Ogni formula corretta ha un invariante.',
        cs: 'Každá správná formule má invariant.',
      },
      stamp: {
        en: 'well-formed?',
        ru: 'верно?',
        kk: 'дұрыс па?',
        it: 'ben formata?',
        cs: 'správně?',
      },
    },
  },
];

export const projectsText = {
  en: {
    nav: 'Projects',
    title: 'Projects',
    intro: 'What I have built, what I am building now and what I want to build next.',
    hint: 'Press a poster to tear it off the wall and read about the project.',
    tear: 'Tear off the poster: {name}',
    rehang: 'Hang the poster back',
    status: { built: 'Built', building: 'In development', planned: 'Planned' },
  },
  ru: {
    nav: 'Проекты',
    title: 'Проекты',
    intro: 'Что я уже создал, над чем работаю сейчас и что хочу создать дальше.',
    hint: 'Нажмите на плакат, чтобы сорвать его со стены и прочитать о проекте.',
    tear: 'Сорвать плакат: {name}',
    rehang: 'Повесить плакат обратно',
    status: { built: 'Готово', building: 'В разработке', planned: 'В планах' },
  },
  kk: {
    nav: 'Жобалар',
    title: 'Жобалар',
    intro: 'Не жасадым, қазір немен айналысамын және келесі не жасағым келеді.',
    hint: 'Жоба туралы оқу үшін плакатты басып, қабырғадан жұлып алыңыз.',
    tear: 'Плакатты жұлу: {name}',
    rehang: 'Плакатты қайта ілу',
    status: { built: 'Дайын', building: 'Әзірленуде', planned: 'Жоспарда' },
  },
  it: {
    nav: 'Progetti',
    title: 'Progetti',
    intro: 'Ciò che ho realizzato, ciò su cui lavoro ora e ciò che voglio costruire.',
    hint: 'Premi un poster per strapparlo dal muro e leggere il progetto.',
    tear: 'Strappa il poster: {name}',
    rehang: 'Riappendi il poster',
    status: { built: 'Realizzato', building: 'In sviluppo', planned: 'In programma' },
  },
  cs: {
    nav: 'Projekty',
    title: 'Projekty',
    intro: 'Co jsem vytvořil, na čem právě pracuji a co chci postavit dál.',
    hint: 'Stiskněte plakát, strhněte ho ze zdi a přečtěte si o projektu.',
    tear: 'Strhnout plakát: {name}',
    rehang: 'Pověsit plakát zpět',
    status: { built: 'Hotovo', building: 'Ve vývoji', planned: 'V plánu' },
  },
} satisfies Record<Lang, unknown>;

/* ── Poster art ────────────────────────────────────────────────────────────── */

const INK = '#14213A';
const RED = '#C8413B';

/** The printed side of a poster. Sizes are in cqw, so it scales with the poster. Decorative only. */
function PosterFace({ project, lang }: { project: Project; lang: Lang }) {
  const p = project.poster;
  if (project.id === 'ocr') {
    return (
      <div className="poster-face" style={{ background: '#E6B84E', color: INK }}>
        <span className="block text-[4.3cqw] font-medium opacity-80">{p.kicker[lang]}</span>
        <span className="mt-[2.5cqw] block font-serif text-[11.2cqw] font-bold leading-[0.97] tracking-[-0.02em]">
          {p.headline[lang]}
        </span>
        <svg viewBox="0 0 240 150" className="mt-auto w-full" fill="none">
          {[
            [12, 34, -9],
            [44, 22, 3],
            [78, 40, -3],
          ].map(([x, y, r], i) => (
            <g key={i} transform={`rotate(${r} ${x + 40} ${y + 30})`}>
              <rect x={x} y={y} width="80" height="60" fill="#F4D58A" stroke={INK} strokeWidth="3" />
              <path d={`M${x + 6} ${y + 52} l20 -22 l14 14 l10 -10 l24 18`} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
              <circle cx={x + 60} cy={y + 16} r="6" fill={INK} />
            </g>
          ))}
          <rect x="4" y="66" width="168" height="8" fill={RED} opacity="0.25" />
          <line x1="4" y1="70" x2="172" y2="70" stroke={RED} strokeWidth="2.5" />
          <path d="M178 70 h18 m-7 -7 l7 7 l-7 7" stroke={INK} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M202 34 h24 l10 10 v66 h-34 z" fill="#FBF3DD" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          {[52, 62, 72, 82, 92].map((y, i) => (
            <line key={y} x1="208" y1={y} x2={i % 2 ? 224 : 229} y2={y} stroke={INK} strokeWidth="3" strokeLinecap="round" />
          ))}
          <text x="219" y="128" textAnchor="middle" fill={INK} fontSize="13" fontWeight="700" fontFamily="Golos Text, sans-serif">
            .txt
          </text>
        </svg>
        <span className="mt-[4cqw] block border-t-[0.7cqw] border-current pt-[2.6cqw] text-[4.2cqw] font-semibold">
          {p.footer[lang]}
        </span>
      </div>
    );
  }

  if (project.id === 'reader') {
    const PAPER = '#F2EBDD';
    const AMBER = '#F2A65A';
    return (
      <div className="poster-face" style={{ background: '#1F3B73', color: PAPER }}>
        <span className="block text-[4.3cqw] font-medium opacity-80">{p.kicker[lang]}</span>
        <span className="mt-[2.5cqw] block font-serif text-[11.2cqw] font-bold leading-[0.97] tracking-[-0.02em]">
          {p.headline[lang]}
        </span>
        <svg viewBox="0 0 240 150" className="mt-auto w-full" fill="none">
          {/* sync arrows around the book */}
          <path d="M70 52 A52 34 0 0 1 170 46" stroke={AMBER} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M162 38 l9 8 l-11 5" stroke={AMBER} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M170 76 A52 34 0 0 1 70 82" stroke={AMBER} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M79 90 l-9 -8 l11 -5" stroke={AMBER} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* open book */}
          <path d="M120 44 C106 36 92 36 82 40 V84 C92 80 106 80 120 88 Z" fill={PAPER} />
          <path d="M120 44 C134 36 148 36 158 40 V84 C148 80 134 80 120 88 Z" fill={PAPER} opacity="0.85" />
          {[50, 58, 66].map((y) => (
            <g key={y} stroke="#1F3B73" strokeWidth="2" strokeLinecap="round">
              <line x1="90" y1={y} x2="113" y2={y + 2} />
              <line x1="127" y1={y + 2} x2="150" y2={y} />
            </g>
          ))}
          {/* phone, tablet, laptop — all at the same place in the book */}
          <g stroke={PAPER} strokeWidth="3" strokeLinejoin="round">
            <rect x="14" y="104" width="24" height="40" rx="4" />
            <rect x="96" y="104" width="48" height="36" rx="4" />
            <rect x="182" y="104" width="46" height="30" rx="3" />
            <path d="M174 140 h62" strokeLinecap="round" />
          </g>
          {[
            [19, 136, 14],
            [102, 132, 36],
            [188, 126, 34],
          ].map(([x, y, w]) => (
            <g key={x}>
              <line x1={x} y1={y} x2={x + w} y2={y} stroke={PAPER} strokeOpacity="0.3" strokeWidth="3" strokeLinecap="round" />
              <line x1={x} y1={y} x2={x + w * 0.64} y2={y} stroke={AMBER} strokeWidth="3" strokeLinecap="round" />
            </g>
          ))}
        </svg>
        <span className="mt-[4cqw] block border-t-[0.7cqw] border-current pt-[2.6cqw] text-[4.2cqw] font-semibold">
          {p.footer[lang]}
        </span>
      </div>
    );
  }

  // Formula checker: the formula, the bracket depth under each symbol, and a stamp.
  const tokens = ['(', '(', 'p', '→', 'q', ')', '∧', 'p', ')', '→', 'q'];
  let level = 0;
  const depth = tokens.map((tok) => (level += tok === '(' ? 1 : tok === ')' ? -1 : 0));
  const col = (i: number) => 15 + i * 21;
  const base = 92;
  const steps = depth.map((d, i) => `H${col(i) - 10.5} V${base - d * 16} H${col(i) + 10.5}`).join(' ');
  return (
    <div className="poster-face" style={{ background: '#EDE7DB', color: INK }}>
      <span className="block text-[4.3cqw] font-medium opacity-80">{p.kicker[lang]}</span>
      <span className="mt-[2.5cqw] block font-serif text-[11.2cqw] font-bold leading-[0.97] tracking-[-0.02em]">
        {p.headline[lang]}
      </span>
      <span className="relative mt-auto block">
        <svg viewBox="0 0 240 100" className="w-full" fill="none">
          {tokens.map((tok, i) => (
            <text key={i} x={col(i)} y="34" textAnchor="middle" fill={INK} fontSize="21" fontStyle="italic" fontFamily="Literata, Georgia, serif">
              {tok}
            </text>
          ))}
          <line x1="4" y1={base} x2="236" y2={base} stroke={INK} strokeWidth="1.5" strokeDasharray="4 4" opacity="0.55" />
          <path d={`M4 ${base} ${steps} H236`} stroke={RED} strokeWidth="3.5" strokeLinejoin="round" />
        </svg>
        {p.stamp && (
          <span
            className="absolute -top-[22cqw] right-[0cqw] flex h-[22cqw] w-[22cqw] rotate-[-14deg] items-center justify-center rounded-full border-[0.8cqw] text-center font-serif text-[4.4cqw] font-semibold italic leading-tight"
            style={{ borderColor: RED, color: RED }}
          >
            {p.stamp[lang]}
          </span>
        )}
      </span>
      <span className="mt-[4cqw] block border-t-[0.7cqw] border-current pt-[2.6cqw] text-[4.2cqw] font-semibold">
        {p.footer[lang]}
      </span>
    </div>
  );
}

/** Two strips of tape at the top corners. */
function Tape() {
  return (
    <>
      <span aria-hidden className="poster-tape left-[-5%] rotate-[-38deg]" />
      <span aria-hidden className="poster-tape right-[-5%] rotate-[38deg]" />
    </>
  );
}

/* ── Tearing ───────────────────────────────────────────────────────────────── */

const TEAR_MS = 1150;

/** A jagged line from the top of the poster to the bottom, in percent. The same every time for a given seed. */
function tearLine(seed: number): [number, number][] {
  let s = seed;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const points: [number, number][] = [];
  let x = 46 + rand() * 8;
  const steps = 20;
  for (let i = 0; i <= steps; i++) {
    points.push([x, (i / steps) * 100]);
    x = Math.min(66, Math.max(34, x + (i % 2 ? 1 : -1) * (1.2 + rand() * 2.6) + (rand() - 0.5) * 5));
  }
  return points;
}

const pct = ([x, y]: [number, number]) => `${x.toFixed(1)}% ${y.toFixed(1)}%`;

function halves(seed: number) {
  const line = tearLine(seed);
  return {
    left: `polygon(0% 0%, ${line.map(pct).join(', ')}, 0% 100%)`,
    right: `polygon(${pct(line[0])}, 100% 0%, 100% 100%, ${[...line].reverse().map(pct).join(', ')})`,
  };
}

/** Bits of poster that stay stuck under the tape after tearing. */
const SCRAPS = {
  left: 'polygon(0% 0%, 21% 0%, 19% 2.4%, 16% 4.6%, 13% 3.4%, 10% 5.8%, 6.5% 4.2%, 3.5% 7.2%, 0% 6%)',
  right: 'polygon(79% 0%, 100% 0%, 100% 6.4%, 97% 7.6%, 93.5% 5%, 90% 6.6%, 86.5% 3.6%, 83% 5.2%, 80.5% 2.6%)',
};

type State = 'intact' | 'tearing' | 'torn';

function ProjectPoster({ project, index }: { project: Project; index: number }) {
  const { lang } = useApp();
  const t = projectsText[lang];
  const [state, setState] = useState<State>('intact');
  const [rehung, setRehung] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const posterRef = useRef<HTMLButtonElement>(null);
  const focusAfter = useRef<'card' | 'poster' | null>(null);
  const cardId = `project-${project.id}`;
  const cut = halves(index * 7919 + 17);
  const tilt = { '--tilt': `${project.tilt}deg` } as CSSProperties;

  // Move focus to what replaced the pressed button, so keyboard and screen-reader users follow along.
  useEffect(() => {
    if (focusAfter.current === 'card') headingRef.current?.focus({ preventScroll: true });
    if (focusAfter.current === 'poster') posterRef.current?.focus({ preventScroll: true });
    focusAfter.current = null;
  }, [state]);

  useEffect(() => {
    if (state !== 'tearing') return;
    const id = window.setTimeout(() => setState('torn'), TEAR_MS);
    return () => window.clearTimeout(id);
  }, [state]);

  const tear = () => {
    focusAfter.current = 'card';
    setState(prefersReducedMotion() ? 'torn' : 'tearing');
  };
  const rehang = () => {
    focusAfter.current = 'poster';
    setRehung(true);
    setState('intact');
  };

  const status = project.status;

  return (
    <li className="relative" style={tilt}>
      <div className="grid grid-cols-[minmax(0,1fr)]">
        {/* Keeps the slot at least as tall as the poster. self-start: if it stretched to a taller card, its 3:4 shape would widen the column. */}
        <div aria-hidden className="aspect-[3/4] self-start [grid-area:1/1]" />

        {state !== 'intact' && (
          <article
            id={cardId}
            className="project-card relative flex h-full flex-col rounded-[1.25rem] border border-line bg-surface px-6 pb-6 pt-10 [grid-area:1/1] sm:px-7"
          >
            <span className="flex items-center gap-2 text-sm text-muted">
              <span
                aria-hidden
                className={`h-2 w-2 rounded-full ${status === 'built' ? 'bg-accent' : status === 'building' ? 'bg-brass' : 'border border-muted'}`}
              />
              {t.status[status]}
            </span>
            <h2 ref={headingRef} tabIndex={-1} className="mt-3 font-serif text-[1.55rem] font-medium leading-tight tracking-[-0.01em] outline-none">
              {project.name[lang]}
            </h2>
            <p className="mt-3 leading-relaxed text-muted">{project.lead[lang]}</p>
            <ul className="mt-6 space-y-4">
              {project.points.map((point) => (
                <li key={point.title.en} className="flex gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line text-accent">
                    <point.icon aria-hidden className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block font-medium">{point.title[lang]}</span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-muted">{point.text[lang]}</span>
                  </span>
                </li>
              ))}
            </ul>
            <button
              onClick={rehang}
              className="mt-auto flex items-center gap-2 self-start rounded-full pt-6 text-sm text-muted transition-colors hover:text-fg"
            >
              <RotateCcw aria-hidden className="h-4 w-4" />
              {t.rehang}
            </button>
          </article>
        )}

        {state === 'intact' && (
          <button
            ref={posterRef}
            onClick={tear}
            aria-label={t.tear.replace('{name}', project.name[lang])}
            aria-expanded={false}
            aria-controls={cardId}
            className={`poster poster-box aspect-[3/4] self-start text-left [grid-area:1/1] ${rehung ? 'poster-hang' : ''}`}
          >
            <PosterFace project={project} lang={lang} />
            <Tape />
          </button>
        )}

        {state === 'tearing' && (
          <div aria-hidden className="pointer-events-none relative z-10 aspect-[3/4] self-start [grid-area:1/1]">
            <div className="tear-half tear-left poster-box">
              <div className="absolute inset-0" style={{ clipPath: cut.left }}>
                <PosterFace project={project} lang={lang} />
              </div>
            </div>
            <div className="tear-half tear-right poster-box">
              <div className="absolute inset-0" style={{ clipPath: cut.right }}>
                <PosterFace project={project} lang={lang} />
              </div>
            </div>
          </div>
        )}
      </div>

      {state !== 'intact' && (
        <div aria-hidden className="poster-box poster-tilt pointer-events-none absolute inset-x-0 top-0 z-20 aspect-[3/4]">
          <div className="scrap absolute inset-0" style={{ clipPath: SCRAPS.left }}>
            <PosterFace project={project} lang={lang} />
          </div>
          <div className="scrap absolute inset-0" style={{ clipPath: SCRAPS.right }}>
            <PosterFace project={project} lang={lang} />
          </div>
          <Tape />
        </div>
      )}
    </li>
  );
}

export default function ProjectsPage() {
  const { lang } = useApp();
  const t = projectsText[lang];
  return (
    <div className="page pb-24 sm:pb-32">
      <PageIntro
        title={t.title}
        intro={t.intro}
        aside={
          <p className="flex max-w-[16rem] items-start gap-2 text-sm leading-relaxed text-muted">
            <Hand aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-brass" />
            {t.hint}
          </p>
        }
      />
      <ul className="grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((project, i) => (
          <ProjectPoster key={project.id} project={project} index={i} />
        ))}
      </ul>
    </div>
  );
}
