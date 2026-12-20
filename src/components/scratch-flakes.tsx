"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { PALETTE, withAlpha } from "@/config/palette";

export type ScratchFlakesHandle = {
  /** Solta algumas lascas na posição (px, relativa ao canvas). */
  emit: (x: number, y: number, speed?: number) => void;
};

type Flake = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  rot: number;
  vr: number;
  color: string;
};

const MAX_FLAKES = 36;
const COLORS = [PALETTE.lavender, PALETTE.orchid, PALETTE.mist] as const;

/**
 * Camada decorativa: pequenas lascas de película caem quando a raspadinha é
 * raspada. Só anima enquanto existem lascas e respeita prefers-reduced-motion.
 */
export const ScratchFlakes = forwardRef<ScratchFlakesHandle, { className?: string }>(
  function ScratchFlakes({ className = "" }, ref) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const flakesRef = useRef<Flake[]>([]);
    const frameRef = useRef<number | null>(null);
    const sizeRef = useRef({ w: 0, h: 0 });

    useEffect(() => {
      const canvas = canvasRef.current;
      const host = canvas?.parentElement;
      if (!canvas || !host) return;

      const resize = () => {
        const rect = host.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        sizeRef.current = { w: rect.width, h: rect.height };
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
        canvas.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      resize();
      const observer = new ResizeObserver(resize);
      observer.observe(host);

      return () => {
        observer.disconnect();
        if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
        flakesRef.current = [];
      };
    }, []);

    const step = () => {
      frameRef.current = null;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) return;

      const { w, h } = sizeRef.current;
      ctx.clearRect(0, 0, w, h);

      const alive: Flake[] = [];
      for (const flake of flakesRef.current) {
        flake.vy += 0.14;
        flake.vx *= 0.985;
        flake.x += flake.vx;
        flake.y += flake.vy;
        flake.rot += flake.vr;
        flake.life -= 1;
        if (flake.life <= 0 || flake.y > h + 8) continue;

        const alpha = Math.min(1, flake.life / (flake.max * 0.45));
        ctx.save();
        ctx.translate(flake.x, flake.y);
        ctx.rotate(flake.rot);
        ctx.fillStyle = withAlpha(flake.color, 0.85 * alpha);
        ctx.fillRect(-flake.size / 2, -flake.size * 0.28, flake.size, flake.size * 0.56);
        ctx.restore();
        alive.push(flake);
      }
      flakesRef.current = alive;

      if (alive.length > 0) {
        frameRef.current = requestAnimationFrame(step);
      }
    };

    useImperativeHandle(ref, () => ({
      emit(x, y, speed = 0.5) {
        if (typeof window === "undefined") return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        const count = speed > 0.55 ? 2 : 1;
        for (let i = 0; i < count; i++) {
          if (flakesRef.current.length >= MAX_FLAKES) flakesRef.current.shift();
          const life = 34 + Math.random() * 26;
          flakesRef.current.push({
            x: x + (Math.random() - 0.5) * 10,
            y: y + (Math.random() - 0.5) * 10,
            vx: (Math.random() - 0.5) * 1.6,
            vy: -0.8 - Math.random() * 1.1,
            life,
            max: life,
            size: 2.4 + Math.random() * 3.2,
            rot: Math.random() * Math.PI,
            vr: (Math.random() - 0.5) * 0.3,
            color: COLORS[Math.floor(Math.random() * COLORS.length)],
          });
        }
        if (frameRef.current === null) {
          frameRef.current = requestAnimationFrame(step);
        }
      },
    }));

    return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
  },
);
