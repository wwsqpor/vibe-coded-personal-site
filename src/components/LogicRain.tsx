import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { prefersReducedMotion } from '@/lib/transition';

/* ─────────────────────────────────────────────────────────────────────────────
 *  "Digital rain" of mathematical logic for the Extracurricular page.
 *  Columns stream real formulas from the top of the screen to the bottom, one
 *  symbol at a time: a bright head, a fading trail, the occasional flicker.
 *  Logical operators (⊢ ⊨ ≡ →) glint in brass. Plain <canvas> — no libraries.
 *
 *  Colours: change RAIN / HEAD below (e.g. '#3BFF7A' for classic film green).
 * ───────────────────────────────────────────────────────────────────────────── */

const BG = [13, 21, 34]; // matches the dark theme background (#0D1522)
const RAIN = '#5CCFBF'; // trail colour (teal)
const HEAD = '#E8FFF9'; // leading symbol
const BRASS = '#D9B26A'; // highlighted operators
const HIGHLIGHT = new Set(['⊢', '⊨', '≡', '→', '↔']);

const FORMULAS = [
  '∀x(P(x)→Q(x))',
  '∃y¬R(y)',
  '¬(p∨q)≡¬p∧¬q',
  '¬(p∧q)≡¬p∨¬q',
  'p→q≡¬p∨q',
  '(p→q)∧p⊢q',
  'Γ⊢φ',
  'Γ⊨φ',
  'p∨¬p',
  '¬(p∧¬p)',
  '∀x∃y(x<y)',
  'A∧B⊢A',
  'A⊢A∨B',
  'p↔q≡(p→q)∧(q→p)',
  '⊥→φ',
  '¬¬p≡p',
  '(p→q)→(¬q→¬p)',
  '∃x∀yP(x,y)→∀y∃xP(x,y)',
  'x∈A∩B',
  'A⊆B∪C',
  '∅⊆A',
  'ℕ⊂ℤ⊂ℚ⊂ℝ',
  '1∧0=0',
  '1∨0=1',
  '⊤∧φ≡φ',
  '∀ε>0∃δ>0',
];
const SYMBOLS = '∀∃¬∧∨→↔≡⊢⊨⊤⊥∈∉⊆∪∩∅φψΓpqxyPQR01()'.split('');

type Drop = {
  row: number; // current head cell
  stepEvery: number; // seconds per cell
  acc: number;
  queue: string[]; // symbols still to stream
  wait: number; // seconds before this column starts (or restarts)
  recent: number[]; // rows recently written (for flicker)
};

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export default function LogicRain() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const still = prefersReducedMotion();

    let W = 0;
    let H = 0;
    let cell = 20;
    let cols = 0;
    let rows = 0;
    let drops: Drop[] = [];

    const nextQueue = () => {
      // A formula, then 1–3 empty cells before the next one in this column.
      const f = Array.from(pick(FORMULAS));
      const gap = Array.from({ length: 1 + Math.floor(Math.random() * 3) }, () => ' ');
      return [...f, ...gap];
    };

    const newDrop = (startAnywhere: boolean): Drop => ({
      // On first load, drops start spread over the whole screen so it is full of rain at once.
    row: startAnywhere ? Math.floor(Math.random() * rows * 1.1 - rows * 0.3) : -1,
      stepEvery: 0.045 + Math.random() * 0.07,
      acc: 0,
      queue: nextQueue(),
      wait: startAnywhere ? Math.random() * 0.5 : 0.3 + Math.random() * 2.5,
      recent: [],
    });

    const setup = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const s = Math.min(1.1, Math.max(0.8, W / 1300));
      const font = Math.round(17 * s);
      cell = Math.round(font * 1.25);
      cols = Math.ceil(W / cell);
      rows = Math.ceil(H / cell) + 1;
      ctx.font = `${font}px ui-monospace, "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", "Segoe UI Symbol", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = `rgb(${BG.join(',')})`;
      ctx.fillRect(0, 0, W, H);
      // About two thirds of the columns rain at once; the rest stay dark.
      drops = Array.from({ length: cols }, () => {
        const d = newDrop(true);
        if (Math.random() < 0.3) d.wait = 0.8 + Math.random() * 3;
        return d;
      });
    };

    const glyph = (ch: string, col: number, row: number, colour: string, alpha = 1) => {
      if (ch === ' ' || row < 0) return;
      const x = col * cell + cell / 2;
      const y = row * cell + cell / 2;
      // Clear the cell first so a changed symbol does not overlap the old one.
      ctx.globalAlpha = 1;
      ctx.fillStyle = `rgb(${BG.join(',')})`;
      ctx.fillRect(x - cell / 2, y - cell / 2, cell, cell);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = colour;
      ctx.fillText(ch, x, y);
      ctx.globalAlpha = 1;
    };

    const colourFor = (ch: string) => (HIGHLIGHT.has(ch) ? BRASS : RAIN);
    const last: string[] = [];

    const step = (dt: number) => {
      // Fade everything a little each frame: this makes the trails.
      ctx.fillStyle = `rgba(${BG.join(',')},${1 - Math.exp(-dt * 1.9)})`;
      ctx.fillRect(0, 0, W, H);

      drops.forEach((d, c) => {
        if (d.wait > 0) {
          d.wait -= dt;
          return;
        }
        d.acc += dt;
        while (d.acc >= d.stepEvery) {
          d.acc -= d.stepEvery;
          // The previous head turns into a normal trail symbol.
          if (last[c] && d.row >= 0) glyph(last[c], c, d.row, colourFor(last[c]), 0.9);
          d.row += 1;
          if (!d.queue.length) d.queue = nextQueue();
          const ch = d.queue.shift() ?? ' ';
          last[c] = ch;
          glyph(ch, c, d.row, HEAD);
          if (ch !== ' ') {
            d.recent.push(d.row);
            if (d.recent.length > 14) d.recent.shift();
          }
          if (d.row > rows) {
            Object.assign(d, newDrop(false));
            last[c] = '';
          }
        }
        // Flicker: now and then a symbol in the trail changes.
        if (d.recent.length > 3 && Math.random() < dt * 1.6) {
          const r = d.recent[Math.floor(Math.random() * (d.recent.length - 2))];
          const ch = pick(SYMBOLS);
          glyph(ch, c, r, colourFor(ch), 0.55);
        }
      });
    };

    setup();
    let raf = 0;
    let last_t = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(1 / 30, (now - last_t) / 1000);
      last_t = now;
      step(dt);
      raf = requestAnimationFrame(loop);
    };

    if (still) {
      // Reduced motion: render one settled frame and keep it.
      for (let i = 0; i < 240; i++) step(1 / 30);
    } else {
      raf = requestAnimationFrame(loop);
    }

    let timer = 0;
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        setup();
        if (still) for (let i = 0; i < 240; i++) step(1 / 30);
      }, 150);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return createPortal(
    <canvas ref={ref} aria-hidden className="vt-backdrop backdrop-in pointer-events-none fixed inset-0 z-0 h-full w-full" />,
    document.body,
  );
}
