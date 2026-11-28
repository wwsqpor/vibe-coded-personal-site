import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/* ─────────────────────────────────────────────────────────────────────────────
 *  Physics animation for the Interests page (played from the Physics icon).
 *  1. Rockets launch from the bottom with flames and smoke trails and burst
 *     like fireworks at the top of their flight.
 *  2. Two atoms (nucleus + orbiting electrons) rush in from the sides and
 *     collide near the ground: flash, shockwaves, a shower of sparks.
 *  3. A nuclear mushroom cloud: a white-hot fireball rises on a smoky stem,
 *     rolls out into a cap and cools from yellow to orange to grey, with a
 *     dust skirt on the ground and a vapour ring around the stem, then fades.
 *  ~7 s. Click, tap, scroll or press any key to skip. Plain <canvas>.
 * ───────────────────────────────────────────────────────────────────────────── */

type Pt = { x: number; y: number };
type Spark = {
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  life: number;
  age: number;
  size: number;
  color: string;
  drag: number;
  gravity: number;
  trail: boolean;
};
type Smoke = { x: number; y: number; vx: number; vy: number; r: number; age: number; life: number };
type Rocket = {
  from: Pt;
  ctrl: Pt;
  to: Pt;
  launch: number;
  flight: number;
  color: string;
  exploded: boolean;
  pos: Pt;
  angle: number;
};
type Ring = { x: number; y: number; t0: number; maxR: number; width: number; color: string };

const PALETTE_DARK = ['#8EAEF2', '#D9B26A', '#5CCFBF', '#EE8FA9', '#B39AF0'];
const PALETTE_LIGHT = ['#3F66C9', '#C08A2A', '#1FA595', '#D6567C', '#7D5FD6'];

const START_DELAY = 120;
const COLLIDE_AT = 2.55;
const MUSHROOM = 4.6; // seconds the mushroom cloud lasts after the impact
const END = COLLIDE_AT + MUSHROOM;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeIn = (t: number) => Math.pow(clamp01(t), 2.4);
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
const mix = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k);

// Fire colours from hottest to coolest; the last one (smoke) is set per theme.
const FIRE = [
  [255, 248, 228],
  [255, 214, 120],
  [250, 150, 60],
  [205, 88, 52],
  [128, 72, 62],
];

/** Cap puffs in unit space: two rolling tori (left/right) plus a top crown. */
type CapPuff = { side: -1 | 0 | 1; a0: number; d: number; r: number; x: number; y: number; hot: number };
const CAP: CapPuff[] = Array.from({ length: 74 }, (_, i) => {
  const side: -1 | 0 | 1 = i < 30 ? -1 : i < 60 ? 1 : 0;
  const d = 0.12 + Math.random() * 0.4;
  return {
    side,
    a0: Math.random() * Math.PI * 2,
    d,
    r: side === 0 ? 0.24 + Math.random() * 0.14 : 0.2 + Math.random() * 0.17,
    x: (Math.random() - 0.5) * 0.75,
    y: -0.32 - Math.random() * 0.32,
    hot: side === 0 ? 0.35 : 1 - d * 1.4,
  };
});
const STEM = Array.from({ length: 22 }, (_, i) => ({ k: i / 22, w: 0.65 + Math.random() * 0.45, jitter: Math.random() * 6 }));
const SKIRT = Array.from({ length: 30 }, (_, i) => ({ x: (i / 29) * 2 - 1 + (Math.random() - 0.5) * 0.06, r: 0.75 + Math.random() * 0.5, ph: Math.random() * 6 }));
const bezier = (a: Pt, c: Pt, b: Pt, t: number): Pt => ({
  x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * c.x + t * t * b.x,
  y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * c.y + t * t * b.y,
});

export default function PhysicsShow({ onDone, skipLabel }: { onDone: () => void; skipLabel: string }) {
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
    setLeaving(true);
    window.setTimeout(() => finish.current(), 320);
  };

  useEffect(() => {
    const onKey = () => skip();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const dark = document.documentElement.classList.contains('dark');
    const palette = dark ? PALETTE_DARK : PALETTE_LIGHT;
    const ink = dark ? '#E6EBF3' : '#0F192A';
    const smokeRGB = dark ? '170,182,204' : '110,122,145';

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
      s = Math.min(1.15, Math.max(0.62, W / 1250));
    };
    resize();
    window.addEventListener('resize', resize);

    const sparks: Spark[] = [];
    const smoke: Smoke[] = [];
    const rings: Ring[] = [];

    // Rockets: launched from the bottom, arcing up to burst points in the upper part of the screen.
    const rocketSpots = [0.14, 0.36, 0.64, 0.86];
    const rockets: Rocket[] = rocketSpots.map((fx, i) => {
      const from = { x: W * fx, y: H + 40 };
      const to = { x: W * (fx + (fx < 0.5 ? 0.06 : -0.06)), y: H * (0.16 + (i % 2) * 0.1) };
      return {
        from,
        to,
        ctrl: { x: from.x + (fx < 0.5 ? -40 : 40) * s, y: H * 0.55 },
        launch: 0.05 + [0, 0.32, 0.16, 0.46][i],
        flight: 1.25 + (i % 2) * 0.15,
        color: palette[i % palette.length],
        exploded: false,
        pos: { ...from },
        angle: -Math.PI / 2,
      };
    });

    const burst = (x: number, y: number, count: number, speed: number, colors: string[], opts: Partial<Spark> = {}) => {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + Math.random() * 0.3;
        const v = speed * (0.35 + Math.random() * 0.75) * s;
        sparks.push({
          x,
          y,
          px: x,
          py: y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: 0.9 + Math.random() * 0.9,
          age: 0,
          size: (1.4 + Math.random() * 2.4) * s,
          color: colors[Math.floor(Math.random() * colors.length)],
          drag: 1.6,
          gravity: 260,
          trail: true,
          ...opts,
        });
      }
    };

    // Atoms: rush in from both sides and meet just above the "ground" at COLLIDE_AT.
    const ground = () => H * 0.9;
    const centre = () => ({ x: W / 2, y: ground() - 34 * s });
    const atomPos = (side: -1 | 1, t: number): Pt => {
      const c = centre();
      const k = easeIn((t - 0.55) / (COLLIDE_AT - 0.55));
      const startX = side < 0 ? -110 * s : W + 110 * s;
      const x = startX + (c.x + side * 44 * s - startX) * k;
      const y = c.y + Math.sin(t * 3 + (side > 0 ? 1.4 : 0)) * 34 * s * (1 - k) + side * 24 * s * (1 - k);
      return { x, y };
    };

    const drawAtom = (p: Pt, t: number, spin: number, nucleusColors: [string, string], electron: string) => {
      const R = 66 * s;
      ctx.save();
      ctx.translate(p.x, p.y);
      // Orbits
      ctx.lineWidth = 1.4 * s;
      ctx.strokeStyle = dark ? 'rgba(230,235,243,0.45)' : 'rgba(15,25,42,0.35)';
      for (let k = 0; k < 3; k++) {
        ctx.save();
        ctx.rotate(spin + (k * Math.PI) / 3);
        ctx.beginPath();
        ctx.ellipse(0, 0, R, R * 0.36, 0, 0, Math.PI * 2);
        ctx.stroke();
        // Electron on this orbit
        const a = t * (5 + k) + k * 2;
        ctx.fillStyle = electron;
        ctx.shadowColor = electron;
        ctx.shadowBlur = dark ? 10 : 0;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * R, Math.sin(a) * R * 0.36, 4.6 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Nucleus: a small cluster of protons and neutrons
      const n = [
        [0, 0],
        [6, 3],
        [-6, 3],
        [0, -6],
        [5, -4],
        [-5, -4],
        [0, 7],
      ];
      n.forEach(([nx, ny], i) => {
        ctx.fillStyle = nucleusColors[i % 2];
        ctx.beginPath();
        ctx.arc(nx * 1.35 * s, ny * 1.35 * s, 6.6 * s, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    };

    const drawRocket = (r: Rocket, t: number) => {
      const L = 34 * s;
      const Wd = 11 * s;
      ctx.save();
      ctx.translate(r.pos.x, r.pos.y);
      ctx.rotate(r.angle + Math.PI / 2);
      // Flame (flickers)
      const fl = (16 + Math.sin(t * 60 + r.launch * 9) * 4 + Math.random() * 5) * s;
      const g = ctx.createLinearGradient(0, L / 2, 0, L / 2 + fl);
      g.addColorStop(0, '#FFF4D6');
      g.addColorStop(0.35, '#F2B84B');
      g.addColorStop(1, 'rgba(238,110,80,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-Wd * 0.45, L / 2 - 2 * s);
      ctx.quadraticCurveTo(0, L / 2 + fl * 1.2, Wd * 0.45, L / 2 - 2 * s);
      ctx.closePath();
      ctx.fill();
      // Fins
      ctx.fillStyle = r.color;
      ctx.beginPath();
      ctx.moveTo(-Wd / 2, L * 0.15);
      ctx.lineTo(-Wd * 1.05, L / 2 + 2 * s);
      ctx.lineTo(-Wd / 2, L / 2 - 2 * s);
      ctx.closePath();
      ctx.moveTo(Wd / 2, L * 0.15);
      ctx.lineTo(Wd * 1.05, L / 2 + 2 * s);
      ctx.lineTo(Wd / 2, L / 2 - 2 * s);
      ctx.closePath();
      ctx.fill();
      // Body
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.moveTo(0, -L / 2 - 6 * s);
      ctx.quadraticCurveTo(Wd * 0.75, -L * 0.25, Wd / 2, L / 2);
      ctx.lineTo(-Wd / 2, L / 2);
      ctx.quadraticCurveTo(-Wd * 0.75, -L * 0.25, 0, -L / 2 - 6 * s);
      ctx.closePath();
      ctx.fill();
      // Nose cone + window
      ctx.fillStyle = r.color;
      ctx.beginPath();
      ctx.moveTo(0, -L / 2 - 6 * s);
      ctx.quadraticCurveTo(Wd * 0.5, -L * 0.36, Wd * 0.46, -L * 0.22);
      ctx.lineTo(-Wd * 0.46, -L * 0.22);
      ctx.quadraticCurveTo(-Wd * 0.5, -L * 0.36, 0, -L / 2 - 6 * s);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -L * 0.02, Wd * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const smokeColour = dark ? [118, 116, 124] : [132, 126, 124];
    const fireColour = (heat: number) => {
      // heat 1 = white-hot … 0 = cool smoke
      const stops = [...FIRE, smokeColour];
      const x = (1 - clamp01(heat)) * (stops.length - 1);
      const i = Math.min(stops.length - 2, Math.floor(x));
      return mix(stops[i], stops[i + 1], x - i);
    };

    const puff = (x: number, y: number, r: number, rgb: number[], alpha: number) => {
      if (alpha <= 0.01 || r <= 0.5) return;
      const [R, G, B] = rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))));
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${R},${G},${B},${alpha})`);
      g.addColorStop(0.68, `rgba(${R},${G},${B},${alpha * 0.9})`);
      g.addColorStop(1, `rgba(${R},${G},${B},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };

    // The mushroom cloud, drawn for `a` seconds after the impact.
    const drawMushroom = (a: number) => {
      if (a < 0 || a > MUSHROOM) return;
      const G = ground();
      const cx = W / 2;
      const e = easeOut(a / 2.4);
      const heat = clamp01(1 - a / 2.3);
      const alpha = clamp01(a / 0.08) * (1 - clamp01((a - 3.1) / 1.5));
      const riseH = Math.min(H * 0.52, 440 * s);
      const capR = (30 + 155 * e) * s;
      const capY = G - 30 * s - riseH * e - 26 * s * clamp01((a - 2.4) / 2);
      const stemTop = capY + capR * 0.3;
      const stemW = (14 + 30 * e) * s;

      // Glow on the ground under the blast.
      if (heat > 0) {
        const gg = ctx.createRadialGradient(cx, G, 0, cx, G, 340 * s);
        gg.addColorStop(0, `rgba(255,170,80,${0.42 * heat * alpha})`);
        gg.addColorStop(1, 'rgba(255,170,80,0)');
        ctx.fillStyle = gg;
        ctx.fillRect(cx - 360 * s, G - 360 * s, 720 * s, 720 * s);
      }

      // Dust skirt rolling outward along the ground.
      const spread = (40 + 300 * e) * s;
      for (const p of SKIRT) {
        const x = cx + p.x * spread;
        const edge = 1 - Math.abs(p.x);
        const r = (14 + 32 * e) * s * p.r * (0.55 + 0.45 * edge);
        puff(x, G - r * 0.2 + Math.sin(a * 2 + p.ph) * 2, r, fireColour(heat * 0.55 * (0.55 + 0.45 * edge)), alpha * 0.7 * (0.5 + 0.5 * edge));
      }

      // Stem: puffs scrolling upward from the ground into the cap.
      const stemLen = Math.max(0, G - stemTop);
      for (const p of STEM) {
        const k = (p.k + a * 0.32) % 1;
        const y = G - k * stemLen;
        const w = stemW * p.w * (0.75 + 0.55 * k);
        const x = cx + Math.sin(a * 3 + p.jitter + k * 5) * 4 * s;
        puff(x, y, w, fireColour(heat * (0.55 + 0.4 * (1 - k))), alpha * 0.9);
      }

      // Vapour ring around the stem shortly after the blast.
      const rk = (a - 0.5) / 1.2;
      if (rk > 0 && rk < 1) {
        ctx.save();
        ctx.globalAlpha = (1 - rk) * 0.55 * alpha;
        ctx.strokeStyle = dark ? '#E6EBF3' : '#FFFFFF';
        ctx.lineWidth = 3 * s * (1 - rk * 0.5);
        ctx.beginPath();
        const ry = G - stemLen * 0.45;
        const rx = (50 + 170 * easeOut(rk)) * s;
        ctx.ellipse(cx, ry, rx, rx * 0.17, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Cap: two rolling tori (outward over the top) and a crown of puffs.
      for (const p of CAP) {
        let x: number;
        let y: number;
        let shade: number;
        if (p.side === 0) {
          x = cx + p.x * capR + Math.sin(a * 1.7 + p.a0) * 3 * s;
          y = capY + p.y * capR * 0.9;
          shade = 1.04;
        } else {
          const ang = p.a0 + p.side * 1.15 * a;
          x = cx + capR * (p.side * 0.5 + p.d * Math.cos(ang));
          y = capY + capR * (-0.12 + p.d * Math.sin(ang) * 0.72);
          shade = 0.93 - 0.16 * Math.sin(ang);
        }
        const rgb = fireColour(heat * (0.5 + 0.5 * p.hot)).map((v) => v * shade);
        puff(x, y, p.r * capR * 1.05, rgb, alpha * 0.95);
      }

      // Inner fire glow while it is still hot.
      if (heat > 0.05) {
        ctx.save();
        if (dark) ctx.globalCompositeOperation = 'lighter';
        const cg = ctx.createRadialGradient(cx, capY, 0, cx, capY, capR * 0.95);
        cg.addColorStop(0, `rgba(255,210,120,${0.55 * heat * alpha})`);
        cg.addColorStop(1, 'rgba(255,150,60,0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(cx, capY, capR * 0.95, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    let raf = 0;
    let t0 = 0;
    let last = 0;
    let collided = false;

    const frame = (now: number) => {
      if (!t0) {
        t0 = now;
        last = now;
      }
      const t = (now - t0) / 1000;
      const dt = Math.min(1 / 30, (now - last) / 1000);
      last = now;

      ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // Screen shake right after the collision.
      const shakeT = t - COLLIDE_AT;
      if (collided && shakeT < 0.7) {
        const m = (1 - shakeT / 0.7) * 14 * s;
        ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
      }

      // ── Smoke (behind everything) ───────────────────────────────────────
      for (let i = smoke.length - 1; i >= 0; i--) {
        const p = smoke[i];
        p.age += dt;
        if (p.age > p.life) {
          smoke.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        const k = p.age / p.life;
        ctx.fillStyle = `rgba(${smokeRGB},${(1 - k) * 0.16})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (1 + k * 2.2), 0, Math.PI * 2);
        ctx.fill();
      }

      // ── Mushroom cloud ─────────────────────────────────────────────────
      if (collided) drawMushroom(t - COLLIDE_AT);

      // ── Rockets ─────────────────────────────────────────────────────────
      for (const r of rockets) {
        const u = (t - r.launch) / r.flight;
        if (u < 0 || r.exploded) continue;
        if (u >= 1) {
          r.exploded = true;
          burst(r.to.x, r.to.y, 70, 620, [r.color, r.color, '#FFF4D6', palette[(palette.indexOf(r.color) + 2) % palette.length]]);
          rings.push({ x: r.to.x, y: r.to.y, t0: t, maxR: 90 * s, width: 2, color: r.color });
          continue;
        }
        const e = 1 - Math.pow(1 - u, 1.6); // fast launch, slowing near the top
        const p = bezier(r.from, r.ctrl, r.to, e);
        r.angle = Math.atan2(p.y - r.pos.y, p.x - r.pos.x) || r.angle;
        r.pos = p;
        // Exhaust smoke and embers
        const back = { x: p.x - Math.cos(r.angle) * 22 * s, y: p.y - Math.sin(r.angle) * 22 * s };
        smoke.push({
          x: back.x,
          y: back.y,
          vx: (Math.random() - 0.5) * 30,
          vy: 20 + Math.random() * 20,
          r: (4 + Math.random() * 4) * s,
          age: 0,
          life: 0.9 + Math.random() * 0.6,
        });
        if (Math.random() < 0.6) {
          sparks.push({
            x: back.x,
            y: back.y,
            px: back.x,
            py: back.y,
            vx: (Math.random() - 0.5) * 60,
            vy: 60 + Math.random() * 80,
            life: 0.35 + Math.random() * 0.3,
            age: 0,
            size: 1.6 * s,
            color: '#F2B84B',
            drag: 2,
            gravity: 200,
            trail: false,
          });
        }
        drawRocket(r, t);
      }

      // ── Atoms and the collision ─────────────────────────────────────────
      if (!collided && t >= COLLIDE_AT) {
        collided = true;
        const c = centre();
        burst(c.x, c.y, 150, 1100, ['#FFFFFF', '#FFF4D6', ...palette], { life: 1.3, drag: 1.3, gravity: 160 });
        burst(c.x, c.y, 40, 420, ['#F2B84B', '#EE8FA9'], { size: 4 * s, trail: false, drag: 2.2, gravity: 90 });
        rings.push({ x: c.x, y: c.y, t0: t, maxR: Math.max(W, H) * 0.55, width: 4, color: '#FFF4D6' });
        rings.push({ x: c.x, y: c.y, t0: t + 0.12, maxR: Math.max(W, H) * 0.35, width: 2.5, color: palette[0] });
      }
      if (!collided && t > 0.55) {
        const left = atomPos(-1, t);
        const right = atomPos(1, t);
        // Speed lines behind the atoms as they accelerate
        const k = easeIn((t - 0.55) / (COLLIDE_AT - 0.55));
        if (k > 0.15) {
          ctx.lineWidth = 2 * s;
          ctx.lineCap = 'round';
          for (const [p, dir] of [
            [left, -1],
            [right, 1],
          ] as const) {
            for (let j = -1; j <= 1; j++) {
              ctx.strokeStyle = dark ? `rgba(230,235,243,${0.25 * k})` : `rgba(15,25,42,${0.2 * k})`;
              ctx.beginPath();
              ctx.moveTo(p.x + dir * 76 * s, p.y + j * 20 * s);
              ctx.lineTo(p.x + dir * (76 + 130 * k) * s, p.y + j * 20 * s);
              ctx.stroke();
            }
          }
        }
        drawAtom(left, t, t * 2.2, [palette[3], palette[0]], palette[2]);
        drawAtom(right, t, -t * 2.6, [palette[1], palette[4]], palette[0]);
      }

      // ── Shockwave rings ────────────────────────────────────────────────
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        const a = t - r.t0;
        if (a < 0) continue;
        if (a > 0.9) {
          rings.splice(i, 1);
          continue;
        }
        const k = 1 - Math.pow(1 - a / 0.9, 3);
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = (1 - a / 0.9) * 0.8;
        ctx.lineWidth = r.width * s * (1 - k * 0.6);
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.maxR * k, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // ── Sparks ─────────────────────────────────────────────────────────
      ctx.lineCap = 'round';
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.age += dt;
        if (p.age > p.life) {
          sparks.splice(i, 1);
          continue;
        }
        p.px = p.x;
        p.py = p.y;
        const d = Math.exp(-p.drag * dt);
        p.vx *= d;
        p.vy = p.vy * d + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const k = p.age / p.life;
        const alpha = (1 - k) * (0.75 + 0.25 * Math.sin(p.age * 40 + i));
        ctx.globalAlpha = Math.max(0, alpha);
        if (p.trail) {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size;
          ctx.beginPath();
          ctx.moveTo(p.px - (p.x - p.px) * 1.2, p.py - (p.y - p.py) * 1.2);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          ctx.fillStyle = '#FFF8E6';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.7, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1 - k * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // ── Flash at the moment of impact ──────────────────────────────────
      const fa = t - COLLIDE_AT;
      if (collided && fa < 0.5) {
        const c = centre();
        const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, Math.max(W, H) * 0.7);
        const a = (1 - fa / 0.5) * (dark ? 0.55 : 0.45);
        g.addColorStop(0, `rgba(255,248,230,${a})`);
        g.addColorStop(0.35, `rgba(255,236,190,${a * 0.4})`);
        g.addColorStop(1, 'rgba(255,236,190,0)');
        ctx.fillStyle = g;
        ctx.fillRect(-20, -20, W + 40, H + 40);
      }

      if (t > END && sparks.length === 0 && smoke.length === 0 && rings.length === 0) {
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
        style={{ animationDelay: '700ms' }}
      >
        {skipLabel}
      </button>
    </div>,
    document.body,
  );
}
