import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

/* ─────────────────────────────────────────────────────────────────────────────
 *  Star burst for the Achievements page.
 *  Stars and sparkles pop out from behind the page title and fly to every side
 *  of the screen, spinning and twinkling as they fade (~2.6 s).
 *  It never blocks clicks or scrolling. Plain <canvas> — no libraries.
 * ───────────────────────────────────────────────────────────────────────────── */

type Star = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  spin: number;
  born: number;
  life: number;
  color: string;
  kind: 'star' | 'sparkle';
  twinkle: number;
};

const COLORS_DARK = ['#D9B26A', '#F2D08A', '#FFF4D6', '#8EAEF2', '#FFFFFF'];
const COLORS_LIGHT = ['#C08A2A', '#E0A93C', '#F2C14E', '#4D74D6', '#7D5FD6'];

const START_DELAY = 300; // ms — let the page transition settle first
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOutBack = (t: number) => {
  const x = clamp01(t);
  const c = 2.2;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
};

function drawStar(ctx: CanvasRenderingContext2D, r: number) {
  // Five-pointed star with slightly rounded points.
  const inner = r * 0.46;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : inner;
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

function drawSparkle(ctx: CanvasRenderingContext2D, r: number) {
  // Four-pointed sparkle with curved sides.
  const k = r * 0.18;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(k, -k, r, 0);
  ctx.quadraticCurveTo(k, k, 0, r);
  ctx.quadraticCurveTo(-k, k, -r, 0);
  ctx.quadraticCurveTo(-k, -k, 0, -r);
  ctx.closePath();
  ctx.fill();
}

export default function StarBurst({ onDone }: { onDone: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const dark = document.documentElement.classList.contains('dark');
    const colors = dark ? COLORS_DARK : COLORS_LIGHT;

    let W = 0;
    let H = 0;
    let s = 1;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      s = Math.min(1.1, Math.max(0.7, W / 1300));
    };
    resize();
    window.addEventListener('resize', resize);

    const stars: Star[] = [];
    let origin = { x: W / 2, y: H * 0.3 };
    let flashAt = 0;

    const DRAG = 0.9;
    // Distance from the origin to the screen edge in direction a.
    const edgeDistance = (ox: number, oy: number, a: number) => {
      const c = Math.cos(a);
      const sn = Math.sin(a);
      const tx = c > 0 ? (W - ox) / c : c < 0 ? -ox / c : Infinity;
      const ty = sn > 0 ? (H - oy) / sn : sn < 0 ? -oy / sn : Infinity;
      return Math.max(60, Math.min(tx, ty));
    };

    // A burst sends `count` stars in all directions, evenly spread with jitter.
    // Each star's speed is based on how far the screen edge is in its direction,
    // so the burst reaches every side even when the title sits off-centre.
    // `reach` is the range of how far towards the edge (1 = right at the edge).
    const burst = (t: number, count: number, reach: [number, number], ox: number, oy: number) => {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
        const r = reach[0] + Math.random() * (reach[1] - reach[0]);
        const v = Math.min(2600, (edgeDistance(ox, oy, a) * r * DRAG) / 0.74);
        const big = Math.random() < 0.22;
        stars.push({
          x: ox + Math.cos(a) * 8,
          y: oy + Math.sin(a) * 8,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          size: (big ? 9 + Math.random() * 7 : 3 + Math.random() * 5) * s,
          rot: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * 7,
          born: t + Math.random() * 0.08,
          life: 1.7 + Math.random() * 0.9,
          color: colors[Math.floor(Math.random() * colors.length)],
          kind: Math.random() < 0.55 ? 'star' : 'sparkle',
          twinkle: Math.random() * Math.PI * 2,
        });
      }
    };

    let raf = 0;
    let t0 = 0;
    let last = 0;
    let wave = 0;

    const frame = (now: number) => {
      if (!t0) {
        t0 = now;
        last = now;
        // Burst from behind the page title.
        const title = document.querySelector('main h1');
        if (title) {
          const r = title.getBoundingClientRect();
          origin = { x: r.left + Math.min(r.width, 420) / 2, y: r.top + r.height / 2 };
        }
      }
      const t = (now - t0) / 1000;
      const dt = Math.min(1 / 30, (now - last) / 1000);
      last = now;

      // Three waves: a big burst, then two smaller echoes slightly offset.
      if (wave === 0) {
        burst(t, 80, [0.75, 1.4], origin.x, origin.y);
        flashAt = t;
        wave = 1;
      } else if (wave === 1 && t > 0.32) {
        burst(t, 36, [0.45, 1.0], origin.x + 60 * s, origin.y - 10 * s);
        wave = 2;
      } else if (wave === 2 && t > 0.6) {
        burst(t, 28, [0.35, 0.85], origin.x - 50 * s, origin.y + 12 * s);
        wave = 3;
      }

      ctx.clearRect(0, 0, W, H);

      // Soft glow where the burst starts.
      const fa = t - flashAt;
      if (fa < 0.7) {
        const g = ctx.createRadialGradient(origin.x, origin.y, 0, origin.x, origin.y, 220 * s);
        const alpha = (1 - fa / 0.7) * (dark ? 0.35 : 0.25);
        g.addColorStop(0, dark ? `rgba(242,208,138,${alpha})` : `rgba(224,169,60,${alpha})`);
        g.addColorStop(1, 'rgba(242,208,138,0)');
        ctx.fillStyle = g;
        ctx.fillRect(origin.x - 240 * s, origin.y - 240 * s, 480 * s, 480 * s);
      }

      for (let i = stars.length - 1; i >= 0; i--) {
        const st = stars[i];
        const age = t - st.born;
        if (age < 0) continue;
        if (age > st.life || st.x < -40 || st.x > W + 40 || st.y < -40 || st.y > H + 40) {
          stars.splice(i, 1);
          continue;
        }
        // Gentle drag so they glide, plus a whisper of gravity.
        const drag = Math.exp(-DRAG * dt);
        st.vx *= drag;
        st.vy = st.vy * drag + 70 * dt;
        st.x += st.vx * dt;
        st.y += st.vy * dt;
        st.rot += st.spin * dt;

        const k = age / st.life;
        const appear = easeOutBack(age / 0.28);
        const fade = 1 - clamp01((k - 0.55) / 0.45);
        const twinkle = 0.75 + 0.25 * Math.sin(age * 18 + st.twinkle);
        const alpha = clamp01(age / 0.06) * fade * twinkle;
        if (alpha <= 0.01) continue;

        ctx.save();
        ctx.translate(st.x, st.y);
        ctx.rotate(st.rot);
        ctx.scale(appear, appear);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = st.color;
        if (dark) {
          ctx.shadowColor = st.color;
          ctx.shadowBlur = st.size * 1.2;
        }
        if (st.kind === 'star') drawStar(ctx, st.size);
        else drawSparkle(ctx, st.size * 1.15);
        ctx.restore();
      }

      if (wave === 3 && stars.length === 0) {
        doneRef.current();
        return;
      }
      raf = requestAnimationFrame(frame);
    };

    const timer = window.setTimeout(() => {
      raf = requestAnimationFrame(frame);
    }, START_DELAY);

    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return createPortal(
    <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-[60] h-full w-full" />,
    document.body,
  );
}
