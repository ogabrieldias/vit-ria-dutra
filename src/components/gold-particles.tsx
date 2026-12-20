"use client";

import { useEffect, useRef } from "react";
import { PALETTE } from "@/config/palette";

type Particle = {
  x: number;
  y: number;
  radius: number;
  speed: number;
  drift: number;
  phase: number;
  opacity: number;
  color: string;
};

const colors = [PALETTE.violet, PALETTE.orchid, PALETTE.lavender];

export function GoldParticles({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!active || !canvas || !context) return;

    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0;
    let height = 0;
    let frameId: number | null = null;
    let particles: Particle[] = [];

    const resize = () => {
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      const count = Math.min(38, Math.max(12, Math.round((width * height) / 36_000)));
      particles = Array.from({ length: count }, (_, index) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 0.8 + Math.random() * 1.4,
        speed: 0.08 + Math.random() * 0.17,
        drift: 2 + Math.random() * 5,
        phase: index * 1.7,
        opacity: 0.18 + Math.random() * 0.28,
        color: colors[index % colors.length],
      }));
      draw(0, false);
    };

    const draw = (time: number, animate: boolean) => {
      context.clearRect(0, 0, width, height);
      for (const particle of particles) {
        if (animate) {
          particle.y -= particle.speed;
          particle.x += Math.sin(time * 0.00025 + particle.phase) * 0.12;
          if (particle.y < -4) particle.y = height + 4;
          if (particle.x < -4) particle.x = width + 4;
          if (particle.x > width + 4) particle.x = -4;
        }
        context.globalAlpha = particle.opacity;
        context.fillStyle = particle.color;
        context.beginPath();
        context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
    };

    const animate = (time: number) => {
      frameId = null;
      if (document.visibilityState !== "visible" || motionPreference.matches) return;
      draw(time, true);
      frameId = window.requestAnimationFrame(animate);
    };

    const stop = () => {
      if (frameId !== null) window.cancelAnimationFrame(frameId);
      frameId = null;
    };

    const start = () => {
      stop();
      if (document.visibilityState !== "visible") return;
      if (motionPreference.matches) {
        draw(0, false);
        return;
      }
      frameId = window.requestAnimationFrame(animate);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") stop();
      else start();
    };

    resize();
    start();
    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    motionPreference.addEventListener("change", start);

    return () => {
      stop();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      motionPreference.removeEventListener("change", start);
      context.clearRect(0, 0, width, height);
    };
  }, [active]);

  if (!active) return null;
  return <canvas ref={canvasRef} className="gold-particles" aria-hidden="true" />;
}
