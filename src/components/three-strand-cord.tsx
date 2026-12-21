"use client";

import { motion, useReducedMotion } from "motion/react";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const WIDTH = 240;
const HEIGHT = 30;
const STEPS = 90;
const TURNS = 3.5;

const STRANDS = [
  { phase: 0, color: "var(--lavender)" },
  { phase: (2 * Math.PI) / 3, color: "var(--orchid)" },
  { phase: (4 * Math.PI) / 3, color: "var(--violet)" },
] as const;

/** Trança de três fios que se unem nas pontas, como "um cordão de três dobras". */
function strandPath(phase: number): string {
  const points: string[] = [];
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS;
    const taper = Math.sin(Math.PI * t) ** 0.7;
    const x = 8 + (WIDTH - 16) * t;
    const y = HEIGHT / 2 + 7.5 * taper * Math.sin(2 * Math.PI * TURNS * t + phase);
    points.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return points.join("");
}

const PATHS = STRANDS.map((s) => strandPath(s.phase));

/** Ornamento decorativo discreto; os fios se desenham ao entrar na tela. */
export function ThreeStrandCord({ className = "" }: { className?: string }) {
  const reduceMotion = useReducedMotion();

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="cord-fade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="white" stopOpacity="0" />
          <stop offset="0.18" stopColor="white" stopOpacity="1" />
          <stop offset="0.82" stopColor="white" stopOpacity="1" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <mask id="cord-mask">
          <rect width={WIDTH} height={HEIGHT} fill="url(#cord-fade)" />
        </mask>
      </defs>
      <g mask="url(#cord-mask)" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {PATHS.map((d, i) => (
          <g key={i}>
            {/* contorno na cor do fundo cria a sensação de um fio passando por cima do outro */}
            <path d={d} stroke="var(--night)" strokeWidth={3.6} strokeOpacity={0.75} />
            <motion.path
              d={d}
              stroke={STRANDS[i].color}
              strokeWidth={1.5}
              initial={reduceMotion ? false : { pathLength: 0, opacity: 0 }}
              whileInView={{ pathLength: 1, opacity: 1 }}
              viewport={{ once: true, margin: "-8% 0px" }}
              transition={{ duration: 1.6, delay: 0.15 * i, ease: EASE_OUT }}
            />
          </g>
        ))}
      </g>
    </svg>
  );
}
