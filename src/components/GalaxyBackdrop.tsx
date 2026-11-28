import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { prefersReducedMotion } from '@/lib/transition';

/* ─────────────────────────────────────────────────────────────────────────────
 *  Milky Way backdrop for the Achievements page.
 *  A deep-space gradient with the galaxy's glowing band crossing the screen:
 *  a warm core, coloured nebula glow, dark dust lanes and thousands of stars.
 *  The galaxy is painted once into an off-screen canvas; on top of it a few
 *  stars twinkle and an occasional shooting star crosses the sky. The galaxy
 *  drifts slightly as you scroll (parallax). Plain <canvas> — no libraries.
 * ───────────────────────────────────────────────────────────────────────────── */

const gauss = () => {
  // Box–Muller: normally distributed number, mean 0, sd 1
  const u = 1 - Math.random();
  const v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

const STAR_TINTS = ['255,255,255', '214,228,255', '255,244,220', '200,214,255', '255,226,196'];

function paintGalaxy(w: number, h: number, dpr: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.round(w * dpr);
  c.height = Math.round(h * dpr);
  const g = c.getContext('2d');
  if (!g) return c;
  g.scale(dpr, dpr);

  // Deep space
  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#04070F');
  bg.addColorStop(0.5, '#0A1124');
  bg.addColorStop(1, '#05080F');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // The band: a line rising from lower-left to upper-right.
  const p0 = { x: -0.1 * w, y: h * 0.86 };
  const p1 = { x: 1.1 * w, y: h * 0.12 };
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const len = Math.hypot(dx, dy);
  const n = { x: -dy / len, y: dx / len };
  const bandW = Math.max(w, h) * 0.14;
  const along = (u: number, off: number) => ({ x: p0.x + dx * u + n.x * off, y: p0.y + dy * u + n.y * off });
  const area = (w * h) / (1440 * 900);

  const glow = (x: number, y: number, r: number, rgb: string, a: number) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };

  // Nebula glow along the band
  g.globalCompositeOperation = 'lighter';
  const nebula = ['142,174,242', '179,154,240', '232,211,176', '92,207,191', '238,143,169'];
  for (let i = 0; i < 110; i++) {
    const u = Math.random() * 1.1 - 0.05;
    const p = along(u, gauss() * bandW * 0.45);
    const k = Math.random();
    const rgb = k < 0.45 ? nebula[0] : k < 0.65 ? nebula[1] : k < 0.85 ? nebula[2] : k < 0.93 ? nebula[3] : nebula[4];
    glow(p.x, p.y, bandW * (0.3 + Math.random() * 0.8), rgb, 0.025 + Math.random() * 0.04);
  }
  // Galactic core (warm bulge)
  const core = along(0.6, 0);
  glow(core.x, core.y, bandW * 2.2, '232,200,160', 0.16);
  glow(core.x, core.y, bandW * 0.9, '255,226,186', 0.22);
  glow(core.x, core.y, bandW * 0.35, '255,240,214', 0.28);

  // Dense star field inside the band
  for (let i = 0; i < 5200 * area; i++) {
    const u = Math.random() * 1.1 - 0.05;
    const nearCore = Math.exp(-Math.pow((u - 0.6) / 0.18, 2));
    const p = along(u, gauss() * bandW * (0.32 + 0.25 * nearCore));
    const r = Math.random() * 0.75 + 0.2;
    g.fillStyle = `rgba(${STAR_TINTS[Math.floor(Math.random() * STAR_TINTS.length)]},${0.25 + Math.random() * 0.6})`;
    g.fillRect(p.x, p.y, r, r);
  }

  // Dark dust lanes winding along the middle of the band
  g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 90; i++) {
    const u = Math.random() * 1.1 - 0.05;
    const off = Math.sin(u * 11) * bandW * 0.1 + gauss() * bandW * 0.09;
    const p = along(u, off);
    glow(p.x, p.y, bandW * (0.07 + Math.random() * 0.16), '3,5,12', 0.32 + Math.random() * 0.22);
  }

  // Scattered background stars
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 1100 * area; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = Math.random() < 0.92 ? Math.random() * 0.9 + 0.3 : Math.random() * 1.2 + 1;
    g.fillStyle = `rgba(${STAR_TINTS[Math.floor(Math.random() * STAR_TINTS.length)]},${0.3 + Math.random() * 0.6})`;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }

  // A few bright stars with soft halos and glints
  for (let i = 0; i < 22 * Math.max(0.6, area); i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const tint = STAR_TINTS[Math.floor(Math.random() * STAR_TINTS.length)];
    glow(x, y, 10 + Math.random() * 10, tint, 0.35);
    g.strokeStyle = `rgba(${tint},0.35)`;
    g.lineWidth = 0.8;
    const L = 7 + Math.random() * 9;
    g.beginPath();
    g.moveTo(x - L, y);
    g.lineTo(x + L, y);
    g.moveTo(x, y - L);
    g.lineTo(x, y + L);
    g.stroke();
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(x, y, 1.3, 0, Math.PI * 2);
    g.fill();
  }
  g.globalCompositeOperation = 'source-over';
  return c;
}

type Twinkle = { x: number; y: number; r: number; ph: number; sp: number; tint: string };
type Meteor = { x: number; y: number; vx: number; vy: number; age: number; life: number; len: number };

export default function GalaxyBackdrop() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const still = prefersReducedMotion();

    let W = 0;
    let H = 0;
    let dpr = 1;
    let sky: HTMLCanvasElement | null = null;
    let twinkles: Twinkle[] = [];
    let meteor: Meteor | null = null;
    let nextMeteor = 1.5 + Math.random() * 2;

    const build = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      // Taller than the screen so it can drift with scrolling.
      sky = paintGalaxy(W, H * 1.25, dpr);
      twinkles = Array.from({ length: Math.round(110 * Math.max(0.5, (W * H) / (1440 * 900))) }, () => ({
        x: Math.random() * W,
        y: Math.random() * H * 1.25,
        r: 0.7 + Math.random() * 1.3,
        ph: Math.random() * Math.PI * 2,
        sp: 1 + Math.random() * 2.5,
        tint: STAR_TINTS[Math.floor(Math.random() * STAR_TINTS.length)],
      }));
    };

    const draw = (t: number, dt: number) => {
      if (!sky) return;
      const shift = -Math.min(window.scrollY * 0.06, H * 0.25);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(sky, 0, shift * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (still) return;

      for (const s of twinkles) {
        const a = 0.15 + 0.85 * Math.pow(Math.abs(Math.sin(t * s.sp + s.ph)), 3);
        ctx.fillStyle = `rgba(${s.tint},${a})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y + shift, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Occasional shooting star
      nextMeteor -= dt;
      if (!meteor && nextMeteor <= 0) {
        const dir = Math.random() < 0.5 ? -1 : 1;
        const speed = 900 + Math.random() * 500;
        const a = (25 + Math.random() * 20) * (Math.PI / 180);
        meteor = {
          x: dir > 0 ? Math.random() * W * 0.5 : W * 0.5 + Math.random() * W * 0.5,
          y: Math.random() * H * 0.35,
          vx: Math.cos(a) * speed * dir,
          vy: Math.sin(a) * speed,
          age: 0,
          life: 0.7 + Math.random() * 0.4,
          len: 140 + Math.random() * 120,
        };
      }
      if (meteor) {
        meteor.age += dt;
        meteor.x += meteor.vx * dt;
        meteor.y += meteor.vy * dt;
        const k = meteor.age / meteor.life;
        const sp = Math.hypot(meteor.vx, meteor.vy);
        const tx = meteor.x - (meteor.vx / sp) * meteor.len;
        const ty = meteor.y - (meteor.vy / sp) * meteor.len;
        const gr = ctx.createLinearGradient(meteor.x, meteor.y, tx, ty);
        const alpha = Math.sin(Math.PI * Math.min(1, k));
        gr.addColorStop(0, `rgba(255,255,255,${0.9 * alpha})`);
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = gr;
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(meteor.x, meteor.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        if (k >= 1) {
          meteor = null;
          nextMeteor = 3.5 + Math.random() * 4;
        }
      }
    };

    build();
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(1 / 30, (now - last) / 1000);
      last = now;
      draw(now / 1000, dt);
      raf = requestAnimationFrame(loop);
    };

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        build();
        draw(performance.now() / 1000, 0);
      }, 150);
    };
    const onScroll = () => still && draw(0, 0);

    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, { passive: true });
    if (still) draw(0, 0);
    else raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return createPortal(
    <canvas ref={ref} aria-hidden className="vt-backdrop backdrop-in pointer-events-none fixed inset-0 z-0 h-full w-full" />,
    document.body,
  );
}
