import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/* ─────────────────────────────────────────────────────────────────────────────
 *  Fluid intro for the Interests page.
 *  Glass flasks glide in and circle slowly, tilt and pour coloured liquids.
 *  The liquids pool at the bottom of the screen, ripple, then drain away,
 *  leaving the page clean. Plain <canvas> — no libraries.
 *
 *  Timeline (seconds): enter 0–1.1 · pour 1.2–3.2 · flasks leave 3.2–4.1 ·
 *  drain 3.5–5.0. Click, tap, scroll or press any key to skip.
 * ───────────────────────────────────────────────────────────────────────────── */

type Pt = [number, number];
type Shape = { pts: Pt[]; mouth: Pt; side?: -1 | 1 };

const arcPts = (cx: number, cy: number, r: number, a0: number, a1: number, n: number): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });

// Glassware outlines in local units (about 130 tall, centred on 0,0).
const SHAPES: Shape[] = [
  {
    // Erlenmeyer
    pts: [[-9, -62], [-9, -26], [-44, 48], [-46, 55], [-40, 62], [40, 62], [46, 55], [44, 48], [9, -26], [9, -62]],
    mouth: [0, -62],
  },
  {
    // Round-bottom flask
    pts: [
      [-7, -68],
      [-7, -30],
      ...arcPts(0, 12, Math.hypot(7, 42), Math.atan2(-42, -7), Math.atan2(-42, 7) - 2 * Math.PI, 40),
      [7, -30],
      [7, -68],
    ],
    mouth: [0, -68],
  },
  {
    // Test tube
    pts: [[-12, -68], [-12, 42], ...arcPts(0, 42, 12, Math.PI, 0, 14), [12, 42], [12, -68]],
    mouth: [0, -68],
  },
  {
    // Beaker (pours from its spout on the left)
    pts: [[-40, -54], [-34, -50], [-31, 56], [-26, 60], [26, 60], [31, 56], [34, -50]],
    mouth: [-40, -54],
    side: -1,
  },
  {
    // Volumetric flask
    pts: [
      [-6, -74],
      [-6, -14],
      ...arcPts(0, 20, Math.hypot(6, 34), Math.atan2(-34, -6), Math.atan2(-34, 6) - 2 * Math.PI, 36),
      [6, -14],
      [6, -74],
    ],
    mouth: [0, -74],
  },
];

const FLUIDS_DARK = ['#8EAEF2', '#D9B26A', '#5CCFBF', '#B39AF0', '#EE8FA9'];
const FLUIDS_LIGHT = ['#4D74D6', '#C08A2A', '#1FA595', '#7D5FD6', '#D6567C'];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
const easeIn = (t: number) => Math.pow(clamp01(t), 3);
const easeInOut = (t: number) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

type Particle = { x: number; y: number; vx: number; vy: number; alive: boolean };
type Drop = { x: number; y: number; vx: number; vy: number; r: number; color: string };
type Splash = { x: number; t0: number; amp: number };
type Bubble = { x: number; y: number; r: number; vy: number };

type Flask = {
  shape: Shape;
  color: string;
  phase: number;
  delay: number;
  fill: number;
  angle: number;
  pourSign: number;
  pourX: number | null;
  stream: Particle[];
  carry: number;
};

const START_DELAY = 380; // ms — let the page transition finish first
const END = 5.05;

export default function FluidIntro({ onDone, skipLabel }: { onDone: () => void; skipLabel: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [leaving, setLeaving] = useState(false);
  const doneRef = useRef(false);

  const finish = useRef(() => {});
  finish.current = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone();
  };

  const skip = () => {
    if (leaving) return;
    setLeaving(true);
    window.setTimeout(() => finish.current(), 320);
  };

  useEffect(() => {
    const onKey = () => skip();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const dark = document.documentElement.classList.contains('dark');
    const fluids = dark ? FLUIDS_DARK : FLUIDS_LIGHT;
    const glass = dark ? 'rgba(230,235,243,0.62)' : 'rgba(15,25,42,0.5)';
    const glassFill = dark ? 'rgba(230,235,243,0.06)' : 'rgba(255,255,255,0.45)';
    const shine = 'rgba(255,255,255,0.45)';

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
      s = Math.min(1.15, Math.max(0.6, W / 1250));
    };
    resize();
    window.addEventListener('resize', resize);

    const flasks: Flask[] = SHAPES.map((shape, i) => ({
      shape,
      color: fluids[i % fluids.length],
      phase: (i / SHAPES.length) * Math.PI * 2 + 0.4,
      delay: i * 0.09,
      fill: 0.78,
      angle: 0,
      pourSign: 1,
      pourX: null,
      stream: [],
      carry: 0,
    }));
    const drops: Drop[] = [];
    const splashes: Splash[] = [];
    const bubbles: Bubble[] = [];
    const G = 1900;

    // Flask position: a slowly rotating ellipse ("going around"), entering from below, leaving upward.
    const flaskPos = (f: Flask, t: number): Pt => {
      const a = f.phase + t * 0.42;
      const rx = Math.min(W * 0.36, 560);
      const ry = Math.min(H * 0.15, 130);
      const bx = W / 2 + Math.cos(a) * rx;
      const by = H * 0.34 + Math.sin(a) * ry;
      const enter = easeOut((t - f.delay) / 1.1);
      const leave = easeIn((t - 3.25 - f.delay * 0.6) / 0.85);
      const y = by + (1 - enter) * (H * 0.75 + 160) - leave * (by + 220 * s);
      return [bx, y];
    };

    const poolLevel = (t: number) => H * 0.33 * easeInOut((t - 1.45) / 2.0);
    const drain = (t: number) => (H * 0.33 + 120) * Math.pow(clamp01((t - 3.5) / 1.45), 2.2);
    const surfaceAt = (x: number, t: number) => {
      const L = poolLevel(t);
      const calm = Math.min(1, L / 50);
      let y = H - L + drain(t);
      y += calm * (6 * s * Math.sin(x * 0.011 + t * 2.3) + 4 * s * Math.sin(x * 0.027 - t * 3.4));
      for (const sp of splashes) {
        const age = t - sp.t0;
        if (age < 0 || age > 1.4) continue;
        const d = (x - sp.x) / (46 * s);
        y -= sp.amp * Math.exp(-d * d) * Math.exp(-age * 3.2) * Math.cos(age * 13);
      }
      return y;
    };

    const toWorld = (p: Pt, cx: number, cy: number, ang: number): Pt => {
      const c = Math.cos(ang);
      const sn = Math.sin(ang);
      return [cx + (p[0] * c - p[1] * sn) * s, cy + (p[0] * sn + p[1] * c) * s];
    };

    let raf = 0;
    let t0 = 0;
    let last = 0;
    let started = false;

    const frame = (now: number) => {
      if (!started) {
        started = true;
        t0 = now;
        last = now;
      }
      const t = (now - t0) / 1000;
      const dt = Math.min(1 / 30, (now - last) / 1000);
      last = now;

      ctx.clearRect(0, 0, W, H);

      // ── Flasks: motion, tilt, pouring ──────────────────────────────────────
      const geom = flasks.map((f, i) => {
        const [cx, cy] = flaskPos(f, t);
        if (f.pourX === null && t > 1.0 + f.delay) {
          f.pourX = cx;
          f.pourSign = f.shape.side ?? (cx < W / 2 ? -1 : 1);
        }
        const tiltIn = easeInOut((t - 1.0 - f.delay * 1.3) / 0.5);
        const tiltOut = easeInOut((t - 3.0 - f.delay * 0.5) / 0.45);
        const target = (f.pourSign * 118 * Math.PI) / 180;
        f.angle = target * tiltIn * (1 - tiltOut) + Math.sin(t * 2.1 + i) * 0.07;

        const world = f.shape.pts.map((p) => toWorld(p, cx, cy, f.angle));
        const mouth = toWorld(f.shape.mouth, cx, cy, f.angle);

        // Pour when tipped far enough and something is left.
        if (Math.abs(f.angle) > 1.35 && f.fill > 0.02 && t < 3.3) {
          f.carry += dt * 120;
          const n = Math.floor(f.carry);
          f.carry -= n;
          const dirx = (mouth[0] - cx) / (70 * s);
          for (let k = 0; k < n; k++) {
            f.stream.push({
              x: mouth[0],
              y: mouth[1],
              vx: dirx * 70 + (Math.random() - 0.5) * 4,
              vy: 45 + Math.random() * 6,
              alive: true,
            });
            f.fill = Math.max(0, f.fill - 0.0042);
          }
        }
        return { cx, cy, world, mouth };
      });

      // ── Particles (streams) ────────────────────────────────────────────────
      for (const f of flasks) {
        for (const p of f.stream) {
          if (!p.alive) continue;
          p.vy += G * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.y >= surfaceAt(p.x, t) - 2) {
            p.alive = false;
            if (splashes.length > 60) splashes.shift();
            splashes.push({ x: p.x, t0: t, amp: Math.min(13, p.vy * 0.011) * s * 0.35 });
            if (Math.random() < 0.18) {
              drops.push({
                x: p.x,
                y: p.y - 4,
                vx: (Math.random() - 0.5) * 260,
                vy: -(160 + Math.random() * 220),
                r: (1.6 + Math.random() * 2.2) * s,
                color: f.color,
              });
            }
          } else if (p.y > H + 60) p.alive = false;
        }
        // Drop old dead particles from the front of the stream.
        while (f.stream.length && !f.stream[0].alive) f.stream.shift();
      }

      // Streams as smooth ribbons through consecutive particles.
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const f of flasks) {
        const runs: Particle[][] = [];
        let run: Particle[] = [];
        let prev: Particle | null = null;
        for (const p of f.stream) {
          if (!p.alive || (prev && Math.hypot(p.x - prev.x, p.y - prev.y) > 48 * s)) {
            if (run.length) runs.push(run);
            run = [];
          }
          if (p.alive) run.push(p);
          prev = p.alive ? p : null;
        }
        if (run.length) runs.push(run);

        for (const r of runs) {
          if (r.length === 1) {
            ctx.fillStyle = f.color;
            ctx.beginPath();
            ctx.arc(r[0].x, r[0].y, 3.5 * s, 0, Math.PI * 2);
            ctx.fill();
            continue;
          }
          ctx.beginPath();
          ctx.moveTo(r[0].x, r[0].y);
          for (let k = 1; k < r.length - 1; k++) {
            const mx = (r[k].x + r[k + 1].x) / 2;
            const my = (r[k].y + r[k + 1].y) / 2;
            ctx.quadraticCurveTo(r[k].x, r[k].y, mx, my);
          }
          ctx.lineTo(r[r.length - 1].x, r[r.length - 1].y);
          ctx.strokeStyle = f.color;
          ctx.lineWidth = 8.5 * s;
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.32)';
          ctx.lineWidth = 1.6 * s;
          ctx.stroke();
        }
      }

      // ── Pool ──────────────────────────────────────────────────────────────
      const surfTop = H - poolLevel(t) + drain(t);
      if (surfTop < H + 30) {
        const step = 10;
        const surface: Pt[] = [];
        for (let x = -step; x <= W + step; x += step) surface.push([x, surfaceAt(x, t)]);

        const grad = ctx.createLinearGradient(0, 0, W, 0);
        const poured = flasks.filter((f) => f.pourX !== null).sort((a, b) => (a.pourX ?? 0) - (b.pourX ?? 0));
        if (poured.length) {
          poured.forEach((f) => grad.addColorStop(clamp01((f.pourX ?? 0) / W), f.color));
        } else grad.addColorStop(0, fluids[0]);

        ctx.beginPath();
        ctx.moveTo(surface[0][0], H + 200);
        for (const [x, y] of surface) ctx.lineTo(x, y);
        ctx.lineTo(W + step, H + 200);
        ctx.closePath();
        ctx.globalAlpha = 0.93;
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.globalAlpha = 1;

        // Depth: darker towards the bottom.
        const depth = ctx.createLinearGradient(0, surfTop, 0, surfTop + H * 0.33);
        depth.addColorStop(0, 'rgba(0,0,0,0)');
        depth.addColorStop(1, dark ? 'rgba(5,10,20,0.45)' : 'rgba(15,25,42,0.22)');
        ctx.fillStyle = depth;
        ctx.fill();

        // Shine along the surface.
        ctx.beginPath();
        surface.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.strokeStyle = shine;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Bubbles rising through the pool.
        const L = poolLevel(t);
        if (L > 40 && t < 4.2 && Math.random() < dt * 14) {
          bubbles.push({
            x: Math.random() * W,
            y: H - Math.random() * L * 0.6 + drain(t),
            r: (1.8 + Math.random() * 3.6) * s,
            vy: -(30 + Math.random() * 50),
          });
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        ctx.lineWidth = 1.2;
        for (let k = bubbles.length - 1; k >= 0; k--) {
          const b = bubbles[k];
          b.y += b.vy * dt + (drain(t) - drain(t - dt));
          b.x += Math.sin(t * 4 + k) * 0.3;
          if (b.y < surfaceAt(b.x, t) + 4) {
            bubbles.splice(k, 1);
            continue;
          }
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // ── Spray droplets ────────────────────────────────────────────────────
      for (let k = drops.length - 1; k >= 0; k--) {
        const d = drops[k];
        d.vy += G * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        if (d.vy > 0 && d.y >= surfaceAt(d.x, t)) {
          drops.splice(k, 1);
          continue;
        }
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // ── Glassware on top ──────────────────────────────────────────────────
      flasks.forEach((f, i) => {
        const { world, cx } = geom[i];
        const path = new Path2D();
        world.forEach(([x, y], k) => (k ? path.lineTo(x, y) : path.moveTo(x, y)));
        path.closePath();

        ctx.fillStyle = glassFill;
        ctx.fill(path);

        // Liquid: stays level in world space, gathers at the lowest point.
        let lo = -Infinity;
        let hi = Infinity;
        let minX = Infinity;
        let maxX = -Infinity;
        for (const [x, y] of world) {
          lo = Math.max(lo, y);
          hi = Math.min(hi, y);
          minX = Math.min(minX, x);
          maxX = Math.max(maxX, x);
        }
        if (f.fill > 0.005) {
          const level = lo - (lo - hi) * f.fill * 0.86;
          ctx.save();
          ctx.clip(path);
          ctx.beginPath();
          ctx.moveTo(minX - 4, lo + 4);
          for (let x = minX - 4; x <= maxX + 4; x += 4) {
            ctx.lineTo(x, level + Math.sin(x * 0.09 + t * 7 + i) * 2.2 * s);
          }
          ctx.lineTo(maxX + 4, lo + 4);
          ctx.closePath();
          ctx.fillStyle = f.color;
          ctx.globalAlpha = 0.9;
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.restore();
        }

        ctx.lineWidth = 2.2 * s;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = glass;
        ctx.stroke(path);

        // A short highlight on the glass.
        ctx.save();
        ctx.clip(path);
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        const hx = cx - 14 * s * Math.cos(f.angle);
        ctx.moveTo(hx, geom[i].cy - 20 * s);
        ctx.lineTo(hx, geom[i].cy + 22 * s);
        ctx.stroke();
        ctx.restore();
      });

      const streamsLeft = flasks.some((f) => f.stream.length > 0) || drops.length > 0;
      if (t > END && !streamsLeft) {
        finish.current();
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
    <div
      onPointerDown={skip}
      onWheel={skip}
      onTouchMove={skip}
      className={`fixed inset-0 z-[60] cursor-pointer transition-opacity duration-300 ${leaving ? 'opacity-0' : 'opacity-100'}`}
    >
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />
      <button
        onClick={skip}
        className="pop-in absolute bottom-5 right-5 rounded-full border border-line bg-surface/80 px-4 py-2 text-sm text-muted backdrop-blur-md transition-colors hover:text-fg"
        style={{ animationDelay: '900ms' }}
      >
        {skipLabel}
      </button>
    </div>,
    document.body,
  );
}
