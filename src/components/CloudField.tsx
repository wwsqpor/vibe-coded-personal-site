import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { Move, RotateCcw } from 'lucide-react';
import { useApp } from '@/state/AppContext';
import type { Lang } from '@/i18n';
import { prefersReducedMotion } from '@/lib/transition';

/* ─────────────────────────────────────────────────────────────────────────────
 *  Floating space clouds (Achievements page).
 *  Each block of text sits inside a soft cloud made of overlapping puffs with
 *  fog-like edges. The clouds drift on their own all the time, and with a
 *  mouse you can drag them anywhere on the page — or fling them and watch
 *  them glide to a stop. "Put them back" returns everything to its place.
 *  Touch screens keep normal scrolling (dragging is for mouse/pen).
 * ───────────────────────────────────────────────────────────────────────────── */

const cloudText: Record<Lang, { hint: string; reset: string }> = {
  en: { hint: 'Drag the clouds with your mouse to move them around.', reset: 'Put them back' },
  ru: { hint: 'Облака можно перетаскивать мышкой.', reset: 'Вернуть на место' },
  kk: { hint: 'Бұлттарды тінтуірмен жылжытуға болады.', reset: 'Орнына қайтару' },
  it: { hint: 'Puoi trascinare le nuvole con il mouse.', reset: 'Rimetti a posto' },
  cs: { hint: 'Mraky můžete přetahovat myší.', reset: 'Vrátit zpět' },
};

// Puffs in % of the cloud's box: a dense core for the text plus bumps that
// spill over the edges to give each cloud a soft, uneven outline.
type Puff = { l: number; t: number; w: number; h: number; a: number; tint?: 'accent' | 'violet' | 'brass' };
const BASE_PUFFS: Puff[] = [
  { l: -3, t: 4, w: 106, h: 92, a: 0.92 },
  { l: 6, t: -16, w: 36, h: 56, a: 0.78 },
  { l: 32, t: -24, w: 40, h: 62, a: 0.8 },
  { l: 62, t: -14, w: 34, h: 54, a: 0.76 },
  { l: -14, t: 18, w: 32, h: 64, a: 0.72 },
  { l: 82, t: 14, w: 32, h: 68, a: 0.74 },
  { l: -4, t: 50, w: 36, h: 62, a: 0.72 },
  { l: 26, t: 60, w: 42, h: 54, a: 0.74 },
  { l: 58, t: 54, w: 44, h: 58, a: 0.72 },
  { l: 14, t: -6, w: 46, h: 46, a: 0.22, tint: 'accent' },
  { l: 52, t: 40, w: 50, h: 54, a: 0.2, tint: 'violet' },
  { l: 70, t: -8, w: 30, h: 36, a: 0.14, tint: 'brass' },
];

// Small, deterministic variation so every cloud has its own shape.
const seeded = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};
const puffsFor = (i: number): Puff[] =>
  BASE_PUFFS.map((p, k) => ({
    ...p,
    l: p.l + (seeded(i * 31 + k) - 0.5) * 10,
    t: p.t + (seeded(i * 17 + k * 3) - 0.5) * 10,
    w: p.w * (0.9 + seeded(i * 7 + k * 5) * 0.2),
    h: p.h * (0.9 + seeded(i * 13 + k * 11) * 0.2),
  }));

const puffBackground = (p: Puff) => {
  if (p.tint) {
    const c = p.tint === 'accent' ? 'var(--accent)' : p.tint === 'violet' ? '179 154 240' : 'var(--brass)';
    return `radial-gradient(closest-side, rgb(${c} / ${p.a}), rgb(${c} / 0))`;
  }
  return `radial-gradient(closest-side, rgb(var(--surface) / ${p.a}) 0%, rgb(var(--surface) / ${p.a * 0.92}) 72%, rgb(var(--surface) / 0) 100%)`;
};

// A faint luminous rim behind each puff so the cloud's bumpy outline reads clearly.
const rimBackground = (p: Puff) =>
  p.tint ? 'none' : `radial-gradient(closest-side, rgb(var(--fg) / 0.13) 70%, rgb(var(--accent) / 0.08) 86%, rgb(var(--accent) / 0) 100%)`;

// Where each cloud sits on wide screens (left offset and width in %), so they
// are spread out across the page rather than in a column.
const LAYOUT = [
  { ml: 0, w: 52 },
  { ml: 46, w: 52 },
  { ml: 6, w: 50 },
  { ml: 42, w: 54 },
];

type Body = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tilt: number;
  amp: number;
  dragging: boolean;
  returning: boolean;
  bounds: { minX: number; maxX: number; minY: number; maxY: number } | null;
  grab: { px: number; py: number; x: number; y: number; lastX: number; lastY: number; lastT: number } | null;
  f: { ax: number; ay: number; fx: number; fy: number; ph: number; rot: number };
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export default function CloudField({ children }: { children: ReactNode[] }) {
  const { lang } = useApp();
  const t = cloudText[lang];
  const els = useRef<(HTMLLIElement | null)[]>([]);
  const bodies = useRef<Body[]>([]);
  const [order, setOrder] = useState<number[]>(() => children.map((_, i) => i));
  const [moved, setMoved] = useState(false);

  if (bodies.current.length !== children.length) {
    bodies.current = children.map((_, i) => ({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      tilt: 0,
      amp: 1,
      dragging: false,
      returning: false,
      bounds: null,
      grab: null,
      f: {
        ax: 16 + seeded(i + 1) * 16,
        ay: 14 + seeded(i + 9) * 14,
        fx: 0.05 + seeded(i + 3) * 0.05,
        fy: 0.07 + seeded(i + 5) * 0.06,
        ph: seeded(i + 7) * Math.PI * 2,
        rot: 0.8 + seeded(i + 11) * 1.2,
      },
    }));
  }

  // One animation loop moves every cloud: gentle drift + drag + fling + return.
  useEffect(() => {
    const still = prefersReducedMotion();
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(1 / 30, (now - last) / 1000);
      last = now;
      const time = now / 1000;
      bodies.current.forEach((b, i) => {
        const el = els.current[i];
        if (!el) return;

        if (b.returning) {
          const k = Math.min(1, dt * 5);
          b.x += -b.x * k;
          b.y += -b.y * k;
          if (Math.abs(b.x) < 0.5 && Math.abs(b.y) < 0.5) {
            b.x = 0;
            b.y = 0;
            b.returning = false;
          }
        } else if (!b.dragging && (Math.abs(b.vx) > 2 || Math.abs(b.vy) > 2)) {
          // Fling: glide with friction and bounce softly off the page edges.
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          const fr = Math.exp(-3.2 * dt);
          b.vx *= fr;
          b.vy *= fr;
          if (b.bounds) {
            if (b.x < b.bounds.minX || b.x > b.bounds.maxX) {
              b.x = clamp(b.x, b.bounds.minX, b.bounds.maxX);
              b.vx *= -0.45;
            }
            if (b.y < b.bounds.minY || b.y > b.bounds.maxY) {
              b.y = clamp(b.y, b.bounds.minY, b.bounds.maxY);
              b.vy *= -0.45;
            }
          }
        }

        // Drift fades out while held and back in after release.
        const targetAmp = b.dragging || still ? 0 : 1;
        b.amp += (targetAmp - b.amp) * Math.min(1, dt * 2.5);
        b.tilt *= Math.exp(-dt * 4);

        const w = 2 * Math.PI;
        const fx = Math.sin(time * b.f.fx * w + b.f.ph) * b.f.ax * b.amp;
        const fy = Math.cos(time * b.f.fy * w + b.f.ph * 1.3) * b.f.ay * b.amp;
        const rot = Math.sin(time * 0.06 * w + b.f.ph) * b.f.rot * b.amp + b.tilt;
        el.style.transform = `translate3d(${(b.x + fx).toFixed(1)}px, ${(b.y + fy).toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const onDown = (e: ReactPointerEvent<HTMLLIElement>, i: number) => {
    if (e.pointerType === 'touch' || e.button !== 0) return;
    const el = els.current[i];
    const b = bodies.current[i];
    if (!el) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);

    // Keep the cloud on the page: work out how far it may travel each way.
    const r = el.getBoundingClientRect();
    const docH = document.documentElement.scrollHeight;
    const top = r.top + window.scrollY - b.y;
    const bottom = r.bottom + window.scrollY - b.y;
    b.bounds = {
      minX: 8 - (r.left - b.x),
      maxX: window.innerWidth - 8 - (r.right - b.x),
      minY: 84 - top,
      maxY: docH - 24 - bottom,
    };
    b.dragging = true;
    b.returning = false;
    b.vx = 0;
    b.vy = 0;
    b.grab = { px: e.clientX, py: e.clientY, x: b.x, y: b.y, lastX: b.x, lastY: b.y, lastT: performance.now() };
    setOrder((o) => [...o.filter((n) => n !== i), i]);
  };

  const onMove = (e: ReactPointerEvent<HTMLLIElement>, i: number) => {
    const b = bodies.current[i];
    if (!b.dragging || !b.grab || !b.bounds) return;
    const nx = clamp(b.grab.x + e.clientX - b.grab.px, b.bounds.minX, b.bounds.maxX);
    const ny = clamp(b.grab.y + e.clientY - b.grab.py, b.bounds.minY, b.bounds.maxY);
    const now = performance.now();
    const dt = Math.max(1, now - b.grab.lastT) / 1000;
    // Smoothed velocity for the fling, and a little tilt in the direction of travel.
    b.vx = b.vx * 0.6 + ((nx - b.grab.lastX) / dt) * 0.4;
    b.vy = b.vy * 0.6 + ((ny - b.grab.lastY) / dt) * 0.4;
    b.tilt = clamp(b.tilt + (nx - b.x) * 0.12, -9, 9);
    b.x = nx;
    b.y = ny;
    b.grab.lastX = nx;
    b.grab.lastY = ny;
    b.grab.lastT = now;
  };

  const onUp = (e: ReactPointerEvent<HTMLLIElement>, i: number) => {
    const b = bodies.current[i];
    if (!b.dragging) return;
    b.dragging = false;
    els.current[i]?.releasePointerCapture(e.pointerId);
    // A slow release just drops the cloud; a quick flick throws it.
    if (performance.now() - (b.grab?.lastT ?? 0) > 80) {
      b.vx = 0;
      b.vy = 0;
    }
    b.vx = clamp(b.vx, -2400, 2400);
    b.vy = clamp(b.vy, -2400, 2400);
    b.grab = null;
    if (Math.abs(b.x) > 2 || Math.abs(b.y) > 2 || Math.abs(b.vx) > 2) setMoved(true);
  };

  const reset = () => {
    bodies.current.forEach((b) => {
      b.vx = 0;
      b.vy = 0;
      b.returning = true;
    });
    setMoved(false);
  };

  return (
    <div>
      <div className="mb-10 hidden min-h-10 flex-wrap items-center gap-4 text-sm text-muted [@media(hover:hover)_and_(pointer:fine)]:flex">
        <span className="inline-flex items-center gap-2">
          <Move className="h-4 w-4 text-accent" />
          {t.hint}
        </span>
        {moved && (
          <button onClick={reset} className="btn-quiet pop-in py-2 text-sm">
            <RotateCcw className="h-4 w-4" />
            {t.reset}
          </button>
        )}
      </div>

      <ol className="space-y-24 pb-10 pt-6 md:space-y-32">
        {children.map((child, i) => {
          const pos = LAYOUT[i % LAYOUT.length];
          return (
            <li
              key={i}
              ref={(el) => (els.current[i] = el)}
              onPointerDown={(e) => onDown(e, i)}
              onPointerMove={(e) => onMove(e, i)}
              onPointerUp={(e) => onUp(e, i)}
              onPointerCancel={(e) => onUp(e, i)}
              style={
                {
                  zIndex: 10 + order.indexOf(i),
                  '--ml': `${pos.ml}%`,
                  '--w': `${pos.w}%`,
                } as CSSProperties
              }
              className="cloud relative will-change-transform md:ml-[var(--ml)] md:w-[var(--w)] [@media(hover:hover)_and_(pointer:fine)]:cursor-grab [@media(hover:hover)_and_(pointer:fine)]:select-none [@media(hover:hover)_and_(pointer:fine)]:active:cursor-grabbing"
            >
              <div aria-hidden className="pointer-events-none absolute inset-0">
                {puffsFor(i).map((p, k) => (
                  <span
                    key={`rim-${k}`}
                    className="cloud-puff absolute rounded-full"
                    style={{
                      left: `${p.l - p.w * 0.05}%`,
                      top: `${p.t - p.h * 0.05}%`,
                      width: `${p.w * 1.1}%`,
                      height: `${p.h * 1.1}%`,
                      background: rimBackground(p),
                      animationDelay: `${-((i * 3 + k) % 9)}s`,
                      animationDuration: `${8 + ((k * 7 + i) % 6)}s`,
                    }}
                  />
                ))}
                {puffsFor(i).map((p, k) => (
                  <span
                    key={k}
                    className="cloud-puff absolute rounded-full"
                    style={{
                      left: `${p.l}%`,
                      top: `${p.t}%`,
                      width: `${p.w}%`,
                      height: `${p.h}%`,
                      background: puffBackground(p),
                      animationDelay: `${-((i * 3 + k) % 9)}s`,
                      animationDuration: `${8 + ((k * 7 + i) % 6)}s`,
                    }}
                  />
                ))}
              </div>
              <div className="relative px-9 py-10 sm:px-14 sm:py-12">{child}</div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
