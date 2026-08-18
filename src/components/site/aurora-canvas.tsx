"use client";

import { useEffect, useRef } from "react";

export function AuroraCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const node = ref.current;
    const context = node?.getContext("2d");
    if (!node || !context) return;
    const canvas: HTMLCanvasElement = node;
    const ctx: CanvasRenderingContext2D = context;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let mobile = width < 768;
    let frame = 0;
    const mouse = { x: width / 2, y: height / 2, tx: width / 2, ty: height / 2, on: false };

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      mobile = width < 768;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    }

    type Star = {
      x: number;
      y: number;
      size: number;
      base: number;
      phase: number;
      tw: number;
      vx: number;
      vy: number;
    };
    const stars: Star[] = [];
    const starN = mobile ? 50 : 120;
    for (let i = 0; i < starN; i += 1) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: 0.3 + Math.random() * 0.9,
        base: 0.12 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
        tw: 0.005 + Math.random() * 0.015,
        vx: (Math.random() - 0.5) * 0.02,
        vy: -(0.02 + Math.random() * 0.05),
      });
    }

    const colors = [
      "rgba(192, 132, 252,",
      "rgba(96, 165, 250,",
      "rgba(45, 212, 191,",
      "rgba(251, 146, 60,",
      "rgba(248, 113, 113,",
      "rgba(250, 204, 21,",
    ];
    type Stroke = {
      r: number;
      angle: number;
      z: number;
      speed: number;
      color: string;
      base: number;
      length: number;
      thick: number;
    };
    const strokes: Stroke[] = [];
    const strokeN = mobile ? 110 : 240;
    const maxR = mobile ? 320 : 480;
    for (let i = 0; i < strokeN; i += 1) {
      strokes.push({
        r: 90 + Math.random() * (maxR - 90),
        angle: Math.random() * Math.PI * 2,
        z: (Math.random() - 0.5) * 240,
        speed: (0.00015 + Math.random() * 0.00035) * (Math.random() > 0.5 ? 1 : -1),
        color: colors[Math.floor(Math.random() * colors.length)],
        base: 0.12 + Math.random() * 0.45,
        length: 5 + Math.random() * 9,
        thick: 0.9 + Math.random() * 0.7,
      });
    }

    const onMove = (x: number, y: number) => {
      mouse.tx = x;
      mouse.ty = y;
      mouse.on = true;
    };
    const onMouse = (event: MouseEvent) => onMove(event.clientX, event.clientY);
    const onTouch = (event: TouchEvent) => {
      if (event.touches[0]) onMove(event.touches[0].clientX, event.touches[0].clientY);
    };
    const off = () => {
      mouse.on = false;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMouse);
    window.addEventListener("mouseleave", off);
    window.addEventListener("touchmove", onTouch, { passive: true });
    window.addEventListener("touchend", off);
    resize();

    const loop = () => {
      if (!mouse.on) {
        mouse.tx += (width / 2 - mouse.tx) * 0.015;
        mouse.ty += (height * 0.5 - mouse.ty) * 0.015;
      }
      mouse.x += (mouse.tx - mouse.x) * 0.07;
      mouse.y += (mouse.ty - mouse.y) * 0.07;
      ctx.clearRect(0, 0, width, height);

      for (const star of stars) {
        star.x += star.vx;
        star.y += star.vy;
        star.phase += star.tw;
        if (star.y < 0 || star.x < 0 || star.x > width) {
          star.x = Math.random() * width;
          star.y = height;
        }
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${(star.base * (0.3 + 0.7 * Math.sin(star.phase))).toFixed(3)})`;
        ctx.fill();
      }

      const centerX = width / 2;
      const centerY = height * 0.55;
      const rotY = ((mouse.x - width / 2) / (width / 2)) * 0.22;
      const rotX = ((mouse.y - height / 2) / (height / 2)) * 0.14;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      for (const stroke of strokes) {
        stroke.angle += stroke.speed;
        const x3 = stroke.r * Math.cos(stroke.angle);
        const y3 = stroke.r * Math.sin(stroke.angle) * 0.42;
        const z3 = stroke.z;
        const rx = x3 * cosY - z3 * sinY;
        const rz = x3 * sinY + z3 * cosY;
        const ry = y3 * cosX - rz * sinX;
        const rz2 = y3 * sinX + rz * cosX;
        const scale = 750 / (750 + rz2);
        let px = centerX + rx * scale;
        let py = centerY + ry * scale;
        const dx = mouse.x - px;
        const dy = mouse.y - py;
        const dist = Math.hypot(dx, dy);
        if (dist < 320 && dist > 0) {
          const pull = (320 - dist) * 0.055;
          px += (dx / dist) * pull;
          py += (dy / dist) * pull;
        }
        const nAngle = stroke.angle + 0.06;
        const nx3 = stroke.r * Math.cos(nAngle);
        const ny3 = stroke.r * Math.sin(nAngle) * 0.42;
        const nrx = nx3 * cosY - z3 * sinY;
        const nrz = nx3 * sinY + z3 * cosY;
        const nry = ny3 * cosX - nrz * sinX;
        const nrz2 = ny3 * sinX + nrz * cosX;
        const nscale = 750 / (750 + nrz2);
        const vx = centerX + nrx * nscale - px;
        const vy = centerY + nry * nscale - py;
        const len = Math.hypot(vx, vy) || 1;
        const opacity = stroke.base * (1.15 - ((rz2 + 120) / 240) * 0.55);
        ctx.beginPath();
        ctx.lineWidth = stroke.thick;
        ctx.strokeStyle = `${stroke.color}${opacity.toFixed(3)})`;
        ctx.moveTo(px - (vx / len) * (stroke.length / 2), py - (vy / len) * (stroke.length / 2));
        ctx.lineTo(px + (vx / len) * (stroke.length / 2), py + (vy / len) * (stroke.length / 2));
        ctx.stroke();
      }

      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouse);
      window.removeEventListener("mouseleave", off);
      window.removeEventListener("touchmove", onTouch);
      window.removeEventListener("touchend", off);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      className="pointer-events-none fixed inset-0 z-0"
      aria-hidden="true"
    />
  );
}
