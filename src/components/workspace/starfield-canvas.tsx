"use client";

import { useEffect, useRef } from "react";

/** Deterministic PRNG so the star layout is identical on every render/resize. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Star = {
  x: number;
  y: number;
  r: number;
  alpha: number;
  color: string;
  layer: number; // 0 far, 1 mid, 2 near
  phase: number;
  speed: number; // twinkle speed (rad/s)
  amp: number; // twinkle amplitude
};

type ShootingStar = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  born: number;
  life: number;
};

// Parallax drift speeds in CSS px per second (very slow), per layer.
const DRIFT = [
  { x: -1.1, y: 0.35 },
  { x: -2.0, y: 0.6 },
  { x: -3.2, y: 0.95 },
];

/**
 * Ultra-clean animated starfield on pure black, Retina canvas:
 * subtle twinkle, very slow 3-layer parallax drift, occasional thin shooting stars.
 * Pauses when the tab is hidden and renders a static sky when prefers-reduced-motion is set.
 */
export function StarfieldCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let reduced = Boolean(motionQuery?.matches);

    let w = 0;
    let h = 0;
    let dpr = 1;
    let stars: Star[] = [];
    let frame = 0;
    let running = false;
    let last = 0;
    let elapsed = 0; // seconds of animation time
    let shooting: ShootingStar | null = null;
    let nextShotAt = 5 + Math.random() * 4;

    const buildStars = () => {
      const rand = mulberry32(0x5a1a1);
      const count = Math.round((w * h) / 2600);
      stars = [];
      for (let i = 0; i < count; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const t = rand();
        const radius = t > 0.965 ? 1.05 : t > 0.82 ? 0.75 : 0.5;
        const alpha = t > 0.965 ? 0.85 : t > 0.82 ? 0.55 : 0.22 + rand() * 0.18;
        const tint = rand();
        const color = tint > 0.9 ? "214, 226, 255" : tint < 0.08 ? "255, 244, 230" : "255, 255, 255";
        const layer = t > 0.965 ? 2 : t > 0.82 ? 1 : 0;
        stars.push({
          x,
          y,
          r: radius,
          alpha,
          color,
          layer,
          phase: rand() * Math.PI * 2,
          speed: 0.35 + rand() * 0.9,
          amp: 0.18 + rand() * 0.22,
        });
      }
    };

    const resize = () => {
      const parent = canvas.parentElement;
      w = parent?.clientWidth || window.innerWidth;
      h = parent?.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 3);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildStars();
      drawFrame();
    };

    const spawnShootingStar = (now: number) => {
      const fromLeft = Math.random() < 0.5;
      const angle = (18 + Math.random() * 22) * (Math.PI / 180);
      const speed = 420 + Math.random() * 220;
      shooting = {
        x: fromLeft ? Math.random() * w * 0.4 : w * (0.6 + Math.random() * 0.4),
        y: Math.random() * h * 0.35,
        vx: (fromLeft ? 1 : -1) * Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        len: 70 + Math.random() * 50,
        born: now,
        life: 0.9 + Math.random() * 0.4,
      };
    };

    const drawFrame = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, w, h);

      const animate = !reduced;
      for (const s of stars) {
        const d = DRIFT[s.layer];
        let x = s.x;
        let y = s.y;
        let a = s.alpha;
        if (animate) {
          x = (((s.x + d.x * elapsed) % w) + w) % w;
          y = (((s.y + d.y * elapsed) % h) + h) % h;
          const tw = Math.sin(s.phase + elapsed * s.speed);
          a = Math.max(0.06, Math.min(1, s.alpha * (1 + s.amp * tw)));
        }
        ctx.fillStyle = "rgba(" + s.color + ", " + a.toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(x, y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (animate && shooting) {
        const age = elapsed - shooting.born;
        const p = age / shooting.life;
        if (p >= 1) {
          shooting = null;
        } else {
          const hx = shooting.x + shooting.vx * age;
          const hy = shooting.y + shooting.vy * age;
          const norm = Math.hypot(shooting.vx, shooting.vy) || 1;
          const tx = hx - (shooting.vx / norm) * shooting.len;
          const ty = hy - (shooting.vy / norm) * shooting.len;
          const fade = Math.sin(Math.PI * p); // fade in then out
          const grad = ctx.createLinearGradient(tx, ty, hx, hy);
          grad.addColorStop(0, "rgba(255, 255, 255, 0)");
          grad.addColorStop(1, "rgba(255, 255, 255, " + (0.75 * fade).toFixed(3) + ")");
          ctx.strokeStyle = grad;
          ctx.lineWidth = 0.9;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(hx, hy);
          ctx.stroke();
        }
      }
    };

    const loop = (ts: number) => {
      if (!running) return;
      if (!last) last = ts;
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      // ~30 fps is plenty for slow motion and saves battery on iOS.
      elapsed += dt;
      if (elapsed >= nextShotAt && !shooting) {
        spawnShootingStar(elapsed);
        nextShotAt = elapsed + 5 + Math.random() * 4;
      }
      drawFrame();
      frame = window.requestAnimationFrame(loop);
    };

    const start = () => {
      if (running || reduced || document.hidden) return;
      running = true;
      last = 0;
      frame = window.requestAnimationFrame(loop);
    };

    const stop = () => {
      running = false;
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
    };

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };

    const onMotionChange = () => {
      reduced = Boolean(motionQuery?.matches);
      if (reduced) {
        stop();
        shooting = null;
        drawFrame();
      } else {
        start();
      }
    };

    let resizeFrame = 0;
    const scheduleResize = () => {
      window.cancelAnimationFrame(resizeFrame);
      resizeFrame = window.requestAnimationFrame(resize);
    };

    resize();
    start();
    const observer = new ResizeObserver(scheduleResize);
    if (canvas.parentElement) observer.observe(canvas.parentElement);
    window.addEventListener("resize", scheduleResize);
    document.addEventListener("visibilitychange", onVisibility);
    motionQuery?.addEventListener?.("change", onMotionChange);

    return () => {
      stop();
      window.cancelAnimationFrame(resizeFrame);
      observer.disconnect();
      window.removeEventListener("resize", scheduleResize);
      document.removeEventListener("visibilitychange", onVisibility);
      motionQuery?.removeEventListener?.("change", onMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full"
    />
  );
}
