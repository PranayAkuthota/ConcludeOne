import { useEffect, useRef } from "react";

/** Reads the active theme's foreground so the dots suit light and dark. */
function readForeground() {
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--foreground").trim();
  const [h = "0", sat = "0%", light = "93%"] = raw.split(/\s+/);
  return { h, sat, light };
}

const fgAlpha = (fg, alpha) => `hsla(${fg.h}, ${fg.sat}, ${fg.light}, ${alpha})`;

/**
 * A quiet dot field that responds to the pointer. Dots near the cursor
 * brighten and lean away from it. A tap (or click) sends a soft ripple out.
 * Touch input uses the same path, so phones get the same effect.
 * Respects prefers-reduced-motion by drawing a static field.
 */
export function InteractiveField({ className = "" }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    // Listen on the hero section: the content layer sits above the canvas and
    // would otherwise swallow pointer and touch events.
    const target = container.parentElement || container;
    const ctx = canvas.getContext("2d");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const SPACING = 26;
    const INFLUENCE = 170;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    let width = 0;
    let height = 0;
    let dots = [];
    let frame = 0;
    let running = true;
    const pointer = { x: -9999, y: -9999, active: false };
    const ripples = [];

    const build = () => {
      const rect = container.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      dots = [];
      const offsetX = (width % SPACING) / 2 + SPACING / 2;
      const offsetY = (height % SPACING) / 2 + SPACING / 2;
      for (let y = offsetY; y < height; y += SPACING) {
        for (let x = offsetX; x < width; x += SPACING) {
          dots.push({ x, y, level: 0 });
        }
      }
    };

    const localPoint = (event) => {
      const rect = container.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };

    const draw = (time) => {
      ctx.clearRect(0, 0, width, height);
      const fg = readForeground();

      // Soft halo that follows the pointer, so the response is easy to see.
      if (pointer.active) {
        const halo = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, INFLUENCE);
        halo.addColorStop(0, fgAlpha(fg, 0.12));
        halo.addColorStop(1, fgAlpha(fg, 0));
        ctx.fillStyle = halo;
        ctx.fillRect(pointer.x - INFLUENCE, pointer.y - INFLUENCE, INFLUENCE * 2, INFLUENCE * 2);
      }

      // Drop finished ripples.
      for (let i = ripples.length - 1; i >= 0; i -= 1) {
        if (time - ripples[i].start > 1600) ripples.splice(i, 1);
      }

      for (const dot of dots) {
        const dx = dot.x - pointer.x;
        const dy = dot.y - pointer.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        let target = 0;
        if (pointer.active && dist < INFLUENCE) {
          const t = 1 - dist / INFLUENCE;
          target = t * t;
        }

        let ripple = 0;
        for (const r of ripples) {
          const age = Math.max(0, (time - r.start) / 1600);
          const radius = age * 320;
          const fade = 1 - age;
          const ringDistance = Math.abs(dist - radius);
          ripple = Math.max(ripple, Math.exp(-(ringDistance * ringDistance) / 480) * fade);
        }

        dot.level += (Math.max(target, ripple) - dot.level) * 0.18;
        const level = dot.level;

        // Lean away from the pointer a little.
        const push = level * 7;
        const px = dist > 0 ? dot.x + (dx / dist) * push : dot.x;
        const py = dist > 0 ? dot.y + (dy / dist) * push : dot.y;

        ctx.beginPath();
        ctx.fillStyle = fgAlpha(fg, 0.16 + level * 0.8);
        ctx.arc(px, py, 1 + level * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Expanding rings for taps, so the feedback is clear on touch screens.
      for (const r of ripples) {
        const age = Math.max(0, (time - r.start) / 1600);
        ctx.beginPath();
        ctx.strokeStyle = fgAlpha(fg, 0.35 * (1 - age));
        ctx.lineWidth = 1;
        ctx.arc(r.x, r.y, age * 320, 0, Math.PI * 2);
        ctx.stroke();
      }
    };

    const loop = (time) => {
      if (!running) return;
      if (!document.hidden) draw(time);
      frame = requestAnimationFrame(loop);
    };

    const onPointerMove = (event) => {
      const p = localPoint(event);
      pointer.x = p.x;
      pointer.y = p.y;
      pointer.active = true;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const onPointerDown = (event) => {
      const p = localPoint(event);
      ripples.push({ x: p.x, y: p.y, start: performance.now() });
      pointer.x = p.x;
      pointer.y = p.y;
      pointer.active = true;
      if (event.pointerType === "touch") {
        // Keep the glow briefly after a tap, then let it settle.
        window.setTimeout(() => {
          pointer.active = false;
        }, 700);
      }
    };

    build();
    if (reduceMotion) {
      draw(0);
    } else {
      frame = requestAnimationFrame(loop);
    }

    const resizeObserver = new ResizeObserver(() => {
      build();
      if (reduceMotion) draw(0);
    });
    resizeObserver.observe(container);

    target.addEventListener("pointermove", onPointerMove);
    target.addEventListener("pointerleave", onPointerLeave);
    target.addEventListener("pointerdown", onPointerDown);

    return () => {
      running = false;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      target.removeEventListener("pointermove", onPointerMove);
      target.removeEventListener("pointerleave", onPointerLeave);
      target.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 select-none ${className}`}
      style={{
        maskImage: "radial-gradient(ellipse 75% 70% at 50% 45%, black 35%, transparent 100%)",
        WebkitMaskImage: "radial-gradient(ellipse 75% 70% at 50% 45%, black 35%, transparent 100%)",
      }}
    >
      <canvas ref={canvasRef} className="block" />
    </div>
  );
}
