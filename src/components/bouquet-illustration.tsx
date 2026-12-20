"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

/**
 * Ilustração vetorial do buquê (decorativa). Todas as formas são geradas
 * por funções determinísticas (sem Math.random), em lavanda e roxo, usando
 * apenas os tokens da paleta oficial. A revelação é progressiva (arco,
 * hastes, folhas, flores, laço); o balanço contínuo é lento e discreto, e
 * desligado com prefers-reduced-motion.
 */

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/* ───────── utilidades geométricas ───────── */

const f = (n: number): string => String(Math.round(n * 10) / 10);
const rad = (deg: number): number => (deg * Math.PI) / 180;
const mix = (a: string, b: string, pct: number): string =>
  `color-mix(in srgb, ${a} ${pct}%, ${b})`;

const C = {
  night: "var(--night)",
  plum: "var(--plum)",
  violet: "var(--violet)",
  orchid: "var(--orchid)",
  lavender: "var(--lavender)",
  mist: "var(--mist)",
} as const;

type Pt = { x: number; y: number };

/** Curva quadrática a partir de (0,0) em direção ao ângulo (graus a partir da vertical). */
function branchCurve(len: number, angle: number, bend: number) {
  const end: Pt = { x: Math.sin(rad(angle)) * len, y: -Math.cos(rad(angle)) * len };
  const ctrl: Pt = { x: end.x * 0.2 + bend * len, y: end.y * 0.55 };
  const point = (t: number): Pt => ({
    x: 2 * (1 - t) * t * ctrl.x + t * t * end.x,
    y: 2 * (1 - t) * t * ctrl.y + t * t * end.y,
  });
  const heading = (t: number): number => {
    const dx = 2 * (1 - t) * ctrl.x + 2 * t * (end.x - ctrl.x);
    const dy = 2 * (1 - t) * ctrl.y + 2 * t * (end.y - ctrl.y);
    return (Math.atan2(dx, -dy) * 180) / Math.PI;
  };
  return { d: `M0 0Q${f(ctrl.x)} ${f(ctrl.y)} ${f(end.x)} ${f(end.y)}`, point, heading, end };
}

/** Pétala larga voltada para cima, com ponta levemente arredondada. */
const petalPath = (h: number, w: number): string =>
  `M0 0C${f(-w * 0.95)} ${f(-h * 0.2)} ${f(-w * 1.05)} ${f(-h * 0.8)} ${f(-w * 0.3)} ${f(-h * 0.97)}` +
  `Q0 ${f(-h * 1.05)} ${f(w * 0.3)} ${f(-h * 0.97)}` +
  `C${f(w * 1.05)} ${f(-h * 0.8)} ${f(w * 0.95)} ${f(-h * 0.2)} 0 0Z`;

const leafPath = (s: number): string =>
  `M0 0C${f(-s * 0.55)} ${f(-s * 0.3)} ${f(-s * 0.5)} ${f(-s * 0.82)} 0 ${f(-s)}` +
  `C${f(s * 0.5)} ${f(-s * 0.82)} ${f(s * 0.55)} ${f(-s * 0.3)} 0 0Z`;

const budPath = (s: number): string =>
  `M0 0C${f(-s * 0.42)} ${f(-s * 0.25)} ${f(-s * 0.4)} ${f(-s * 0.8)} 0 ${f(-s)}` +
  `C${f(s * 0.4)} ${f(-s * 0.8)} ${f(s * 0.42)} ${f(-s * 0.25)} 0 0Z`;

/* ───────── gradientes (ids únicos) ───────── */

type Stop = [offset: number, color: string];

function Grad({ id, stops }: { id: string; stops: Stop[] }) {
  return (
    <linearGradient id={id} x1="0" y1="1" x2="0" y2="0">
      {stops.map(([o, c]) => (
        <stop key={o} offset={o} style={{ stopColor: c }} />
      ))}
    </linearGradient>
  );
}

const THEMES = {
  deep: {
    o: [[0, mix(C.plum, C.night, 70)], [1, mix(C.violet, C.plum, 62)]],
    m: [[0, mix(C.plum, C.night, 85)], [1, mix(C.violet, C.plum, 78)]],
    i: [[0, C.plum], [1, mix(C.violet, C.orchid, 70)]],
  },
  mid: {
    o: [[0, mix(C.violet, C.plum, 70)], [1, mix(C.orchid, C.violet, 72)]],
    m: [[0, C.violet], [1, mix(C.orchid, C.lavender, 80)]],
    i: [[0, mix(C.orchid, C.violet, 60)], [1, mix(C.lavender, C.orchid, 70)]],
  },
  light: {
    o: [[0, C.orchid], [1, mix(C.lavender, C.orchid, 78)]],
    m: [[0, mix(C.orchid, C.lavender, 55)], [1, mix(C.mist, C.lavender, 55)]],
    i: [[0, C.lavender], [1, C.mist]],
  },
} as const satisfies Record<string, Record<string, Stop[]>>;

type ThemeName = keyof typeof THEMES;

/* ───────── flores ───────── */

const PEONY_RINGS = [
  { n: 9, len: 1, w: 0.62, off: 0, g: "o" },
  { n: 7, len: 0.8, w: 0.56, off: 0.5, g: "m" },
  { n: 6, len: 0.58, w: 0.5, off: 0.25, g: "i" },
  { n: 5, len: 0.34, w: 0.42, off: 0.1, g: "i" },
] as const;

function Peony({ r, theme, seed }: { r: number; theme: ThemeName; seed: number }) {
  return (
    <g>
      {PEONY_RINGS.map((ring, ringIndex) => {
        const step = 360 / ring.n;
        const h = r * ring.len;
        const w = r * ring.w * 0.62;
        return (
          <g key={ringIndex}>
            {Array.from({ length: ring.n }, (_, i) => {
              const jitter = Math.sin(seed * 7.3 + ringIndex * 3.1 + i * 1.7) * 4;
              const angle = i * step + ring.off * step + seed * 11 + jitter;
              return (
                <g key={i} transform={`rotate(${f(angle)})`}>
                  <path
                    d={petalPath(h, w)}
                    fill={`url(#bq-${theme}-${ring.g})`}
                    stroke={C.mist}
                    strokeOpacity={0.16}
                    strokeWidth={0.7}
                  />
                  <path
                    d={`M0 ${f(-h * 0.14)}Q${f(w * 0.06)} ${f(-h * 0.5)} 0 ${f(-h * 0.78)}`}
                    fill="none"
                    stroke={C.mist}
                    strokeOpacity={0.12}
                    strokeWidth={0.7}
                    strokeLinecap="round"
                  />
                </g>
              );
            })}
          </g>
        );
      })}
      <circle r={r * 0.13} fill="url(#bq-core)" />
    </g>
  );
}

function Anemone({ r, seed }: { r: number; seed: number }) {
  return (
    <g>
      {Array.from({ length: 6 }, (_, i) => (
        <path
          key={`a${i}`}
          d={petalPath(r * 0.98, r * 0.34)}
          transform={`rotate(${f(i * 60 + seed * 9)})`}
          fill="url(#bq-anemone)"
          stroke={C.violet}
          strokeOpacity={0.22}
          strokeWidth={0.7}
        />
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <path
          key={`b${i}`}
          d={petalPath(r * 0.74, r * 0.3)}
          transform={`rotate(${f(i * 60 + 30 + seed * 9)})`}
          fill="url(#bq-anemone-in)"
          stroke={C.violet}
          strokeOpacity={0.18}
          strokeWidth={0.6}
        />
      ))}
      <circle r={r * 0.2} fill="url(#bq-anemone-core)" />
      {Array.from({ length: 16 }, (_, i) => {
        const a = rad(i * 22.5);
        return (
          <g key={i}>
            <line
              x1={f(Math.sin(a) * r * 0.2)}
              y1={f(-Math.cos(a) * r * 0.2)}
              x2={f(Math.sin(a) * r * 0.31)}
              y2={f(-Math.cos(a) * r * 0.31)}
              stroke={C.lavender}
              strokeOpacity={0.55}
              strokeWidth={0.6}
            />
            <circle
              cx={f(Math.sin(a) * r * 0.33)}
              cy={f(-Math.cos(a) * r * 0.33)}
              r={1.5}
              fill={C.lavender}
            />
          </g>
        );
      })}
    </g>
  );
}

/* ───────── ramos, folhas e lavanda ───────── */

function Foliage({ len, angle, bend, leaves, size }: { len: number; angle: number; bend: number; leaves: number; size: number }) {
  const b = branchCurve(len, angle, bend);
  return (
    <g>
      <path d={b.d} fill="none" stroke={mix(C.violet, C.plum, 60)} strokeWidth={2.2} strokeLinecap="round" />
      {Array.from({ length: leaves }, (_, i) => {
        const t = 0.22 + (0.74 * i) / Math.max(1, leaves - 1);
        const p = b.point(t);
        const side = i % 2 === 0 ? 1 : -1;
        const rot = b.heading(t) + side * 52;
        const s = size * (1.05 - t * 0.35);
        return (
          <g key={i} transform={`translate(${f(p.x)} ${f(p.y)}) rotate(${f(rot)})`}>
            <path d={leafPath(s)} fill="url(#bq-leaf)" stroke={C.lavender} strokeOpacity={0.16} strokeWidth={0.7} />
            <path d={`M0 0L0 ${f(-s * 0.86)}`} stroke={C.lavender} strokeOpacity={0.2} strokeWidth={0.6} />
          </g>
        );
      })}
      {(() => {
        const rot = b.heading(1);
        return (
          <g transform={`translate(${f(b.end.x)} ${f(b.end.y)}) rotate(${f(rot)})`}>
            <path d={leafPath(size * 0.7)} fill="url(#bq-leaf)" stroke={C.lavender} strokeOpacity={0.16} strokeWidth={0.7} />
          </g>
        );
      })()}
    </g>
  );
}

function Sprig({ len, angle, bend }: { len: number; angle: number; bend: number }) {
  const b = branchCurve(len, angle, bend);
  const pairs = 9;
  return (
    <g>
      <path d={b.d} fill="none" stroke={mix(C.violet, C.plum, 70)} strokeWidth={1.8} strokeLinecap="round" />
      {Array.from({ length: pairs }, (_, i) => {
        const t = 0.5 + (0.46 * i) / (pairs - 1);
        const p = b.point(t);
        const h = b.heading(t);
        const s = 11 - i * 0.55;
        return [-1, 1].map((side) => (
          <g key={`${i}${side}`} transform={`translate(${f(p.x)} ${f(p.y)}) rotate(${f(h + side * 34)})`}>
            <path d={budPath(s)} fill="url(#bq-bud)" stroke={C.mist} strokeOpacity={0.14} strokeWidth={0.5} />
          </g>
        ));
      })}
      <g transform={`translate(${f(b.end.x)} ${f(b.end.y)}) rotate(${f(b.heading(1))})`}>
        <path d={budPath(10)} fill="url(#bq-bud)" stroke={C.mist} strokeOpacity={0.14} strokeWidth={0.5} />
      </g>
    </g>
  );
}

function Berries({ len, angle, bend }: { len: number; angle: number; bend: number }) {
  const b = branchCurve(len, angle, bend);
  const dots: Array<[number, number, number]> = [
    [0, 0, 3.1],
    [-6.5, 4.5, 2.5],
    [6, 5.5, 2.3],
    [-3, -7, 2.2],
    [4.5, -5.5, 1.8],
  ];
  return (
    <g>
      <path d={b.d} fill="none" stroke={C.lavender} strokeOpacity={0.5} strokeWidth={0.9} strokeLinecap="round" />
      <g transform={`translate(${f(b.end.x)} ${f(b.end.y)})`}>
        {dots.map(([dx, dy, dr], i) => (
          <circle key={i} cx={dx} cy={dy} r={dr} fill={i % 2 ? C.mist : C.lavender} fillOpacity={0.92} />
        ))}
      </g>
    </g>
  );
}

/* ───────── composição ───────── */

const BASE: Pt = { x: 210, y: 452 };

type FlowerSpec = { x: number; y: number; r: number; kind: "peony" | "anemone"; theme?: ThemeName; seed: number };

const BACK_FLOWERS: FlowerSpec[] = [
  { x: 210, y: 134, r: 52, kind: "peony", theme: "deep", seed: 1 },
  { x: 136, y: 178, r: 56, kind: "peony", theme: "deep", seed: 2 },
  { x: 286, y: 174, r: 58, kind: "peony", theme: "deep", seed: 3 },
  { x: 98, y: 262, r: 46, kind: "peony", theme: "deep", seed: 4 },
  { x: 324, y: 266, r: 44, kind: "peony", theme: "deep", seed: 5 },
];
const MID_FLOWERS: FlowerSpec[] = [
  { x: 168, y: 224, r: 62, kind: "peony", theme: "mid", seed: 6 },
  { x: 254, y: 230, r: 60, kind: "peony", theme: "mid", seed: 7 },
  { x: 134, y: 298, r: 52, kind: "peony", theme: "mid", seed: 8 },
  { x: 288, y: 304, r: 50, kind: "peony", theme: "mid", seed: 9 },
  { x: 211, y: 268, r: 58, kind: "peony", theme: "light", seed: 10 },
];
const FRONT_FLOWERS: FlowerSpec[] = [
  { x: 150, y: 352, r: 42, kind: "anemone", seed: 11 },
  { x: 272, y: 354, r: 40, kind: "anemone", seed: 12 },
  { x: 212, y: 350, r: 32, kind: "peony", theme: "light", seed: 13 },
];

const FOLIAGE = [
  { len: 215, angle: -52, bend: -0.05, leaves: 5, size: 36 },
  { len: 215, angle: 52, bend: 0.05, leaves: 5, size: 36 },
  { len: 272, angle: -38, bend: -0.06, leaves: 6, size: 40 },
  { len: 272, angle: 38, bend: 0.06, leaves: 6, size: 40 },
  { len: 300, angle: -22, bend: -0.05, leaves: 6, size: 38 },
  { len: 300, angle: 22, bend: 0.05, leaves: 6, size: 38 },
];
const SPRIGS = [
  { len: 322, angle: -31, bend: -0.1 },
  { len: 372, angle: -17, bend: -0.06 },
  { len: 398, angle: -4, bend: -0.03 },
  { len: 392, angle: 9, bend: 0.04 },
  { len: 360, angle: 22, bend: 0.07 },
  { len: 316, angle: 33, bend: 0.1 },
];
const BERRIES = [
  { len: 262, angle: -42, bend: -0.1 },
  { len: 330, angle: -26, bend: -0.1 },
  { len: 345, angle: 28, bend: 0.1 },
  { len: 262, angle: 42, bend: 0.1 },
  { len: 360, angle: -9, bend: -0.04 },
  { len: 352, angle: 12, bend: 0.05 },
];

const SWAY_CSS = `
.bq-sway-a{transform-origin:210px 452px;animation:bq-sway-a 9s ease-in-out infinite alternate}
.bq-sway-b{transform-origin:210px 452px;animation:bq-sway-b 7s ease-in-out infinite alternate}
.bq-sway-c{transform-origin:210px 452px;animation:bq-sway-c 11s ease-in-out infinite alternate}
.bq-glow{animation:bq-glow 8s ease-in-out infinite alternate}
@keyframes bq-sway-a{from{transform:rotate(-0.8deg)}to{transform:rotate(0.8deg)}}
@keyframes bq-sway-b{from{transform:rotate(-1.4deg)}to{transform:rotate(1.2deg)}}
@keyframes bq-sway-c{from{transform:rotate(0.6deg)}to{transform:rotate(-0.6deg)}}
@keyframes bq-glow{from{opacity:.72}to{opacity:1}}
@media (prefers-reduced-motion:reduce){.bq-sway-a,.bq-sway-b,.bq-sway-c,.bq-glow{animation:none}}
`;

export function BouquetIllustration({ className = "" }: { className?: string }) {
  const reduceMotion = useReducedMotion();

  /** Entrada com escala e opacidade, ancorada no ponto (0,0) do elemento. */
  const pop = (delay: number, from = 0.2) =>
    reduceMotion
      ? { initial: false as const }
      : {
          initial: { opacity: 0, scale: from, rotate: -14 },
          animate: { opacity: 1, scale: 1, rotate: 0 },
          transition: { duration: 1.1, delay, ease: EASE_OUT },
        };

  const draw = (delay: number, duration = 1.2) =>
    reduceMotion
      ? { initial: false as const }
      : {
          initial: { pathLength: 0, opacity: 0 },
          animate: { pathLength: 1, opacity: 1 },
          transition: { duration, delay, ease: EASE_OUT },
        };

  const fade = (delay: number, duration = 1) =>
    reduceMotion
      ? { initial: false as const }
      : {
          initial: { opacity: 0 },
          animate: { opacity: 1 },
          transition: { duration, delay, ease: EASE_OUT },
        };

  const renderFlower = (s: FlowerSpec, i: number, base: number): ReactNode => (
    <g key={`${s.seed}`} transform={`translate(${s.x} ${s.y})`}>
      <motion.g {...pop(base + i * 0.14)}>
        {s.kind === "anemone" ? <Anemone r={s.r} seed={s.seed} /> : <Peony r={s.r} theme={s.theme ?? "mid"} seed={s.seed} />}
      </motion.g>
    </g>
  );

  return (
    <svg
      viewBox="0 0 420 560"
      className={`h-auto w-full ${className}`.trim()}
      aria-hidden="true"
      focusable="false"
      overflow="visible"
    >
      <style>{SWAY_CSS}</style>
      <defs>
        {(Object.keys(THEMES) as ThemeName[]).flatMap((t) =>
          (Object.keys(THEMES[t]) as Array<"o" | "m" | "i">).map((k) => (
            <Grad key={`${t}-${k}`} id={`bq-${t}-${k}`} stops={THEMES[t][k] as unknown as Stop[]} />
          )),
        )}
        <Grad id="bq-leaf" stops={[[0, mix(C.plum, C.night, 80)], [1, mix(C.violet, C.plum, 65)]]} />
        <Grad id="bq-bud" stops={[[0, mix(C.violet, C.plum, 80)], [1, mix(C.lavender, C.orchid, 75)]]} />
        <Grad id="bq-anemone" stops={[[0, mix(C.lavender, C.orchid, 80)], [1, C.mist]]} />
        <Grad id="bq-anemone-in" stops={[[0, C.lavender], [1, mix(C.mist, C.lavender, 80)]]} />
        <radialGradient id="bq-anemone-core">
          <stop offset="0" style={{ stopColor: C.night }} />
          <stop offset="1" style={{ stopColor: C.plum }} />
        </radialGradient>
        <radialGradient id="bq-core">
          <stop offset="0" style={{ stopColor: C.night, stopOpacity: 0.7 }} />
          <stop offset="1" style={{ stopColor: C.night, stopOpacity: 0 }} />
        </radialGradient>
        <radialGradient id="bq-glow" cx="50%" cy="46%" r="52%">
          <stop offset="0" style={{ stopColor: C.orchid, stopOpacity: 0.42 }} />
          <stop offset="0.55" style={{ stopColor: C.violet, stopOpacity: 0.16 }} />
          <stop offset="1" style={{ stopColor: C.violet, stopOpacity: 0 }} />
        </radialGradient>
        <linearGradient id="bq-arch" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: C.plum, stopOpacity: 0.55 }} />
          <stop offset="1" style={{ stopColor: C.night, stopOpacity: 0 }} />
        </linearGradient>
        <linearGradient id="bq-ribbon" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: mix(C.violet, C.plum, 70) }} />
          <stop offset="0.5" style={{ stopColor: mix(C.mist, C.lavender, 60) }} />
          <stop offset="1" style={{ stopColor: mix(C.violet, C.plum, 70) }} />
        </linearGradient>
        <linearGradient id="bq-ribbon-loop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: C.lavender }} />
          <stop offset="1" style={{ stopColor: mix(C.orchid, C.violet, 70) }} />
        </linearGradient>
        <radialGradient id="bq-shadow">
          <stop offset="0" style={{ stopColor: C.night, stopOpacity: 0.7 }} />
          <stop offset="1" style={{ stopColor: C.night, stopOpacity: 0 }} />
        </radialGradient>
      </defs>

      {/* nicho em arco */}
      <motion.path
        d="M44 548V232A166 166 0 0 1 376 232V548"
        fill="url(#bq-arch)"
        {...fade(0.1, 1.4)}
      />
      <motion.path
        d="M44 548V232A166 166 0 0 1 376 232V548"
        fill="none"
        stroke={C.lavender}
        strokeOpacity={0.3}
        strokeWidth={1.2}
        {...draw(0.1, 1.9)}
      />
      <motion.path
        d="M56 548V232A154 154 0 0 1 364 232V548"
        fill="none"
        stroke={C.lavender}
        strokeOpacity={0.14}
        strokeWidth={0.8}
        {...draw(0.35, 1.9)}
      />

      {/* luz de fundo */}
      <g className="bq-glow">
        <motion.ellipse cx={210} cy={250} rx={215} ry={235} fill="url(#bq-glow)" {...fade(0.2, 1.8)} />
      </g>

      {/* hastes agrupadas */}
      <g>
        {[...BACK_FLOWERS, ...MID_FLOWERS, ...FRONT_FLOWERS].map((s, i) => (
          <motion.path
            key={s.seed}
            d={`M${s.x} ${s.y}Q${f(210 + (s.x - 210) * 0.35)} ${f(s.y + (BASE.y - s.y) * 0.55)} ${BASE.x + (s.x - 210) * 0.06} ${BASE.y}`}
            fill="none"
            stroke={mix(C.violet, C.plum, 62)}
            strokeWidth={2.8}
            strokeLinecap="round"
            {...draw(0.5 + i * 0.05, 1.1)}
          />
        ))}
      </g>

      {/* folhagem */}
      <g className="bq-sway-a">
        {FOLIAGE.map((fo, i) => (
          <g key={i} transform={`translate(${BASE.x} ${BASE.y})`}>
            <motion.g {...pop(0.6 + i * 0.08, 0.5)}>
              <Foliage {...fo} />
            </motion.g>
          </g>
        ))}
      </g>

      {/* lavanda e frutinhos (atrás das flores) */}
      <g className="bq-sway-b">
        {SPRIGS.map((sp, i) => (
          <g key={i} transform={`translate(${BASE.x} ${BASE.y})`}>
            <motion.g {...pop(0.9 + i * 0.1, 0.4)}>
              <Sprig {...sp} />
            </motion.g>
          </g>
        ))}
        {BERRIES.map((bb, i) => (
          <g key={i} transform={`translate(${BASE.x} ${BASE.y})`}>
            <motion.g {...fade(1.9 + i * 0.07, 0.9)}>
              <Berries {...bb} />
            </motion.g>
          </g>
        ))}
      </g>

      {/* flores de fundo */}
      <g className="bq-sway-a">{BACK_FLOWERS.map((s, i) => renderFlower(s, i, 1.0))}</g>

      {/* flores médias e da frente */}
      <g className="bq-sway-c">
        {MID_FLOWERS.map((s, i) => renderFlower(s, i, 1.4))}
        {FRONT_FLOWERS.map((s, i) => renderFlower(s, i, 2.0))}
      </g>

      {/* hastes abaixo do laço */}
      <g>
        {[-30, -20, -10, 0, 10, 20, 30].map((dx, i) => (
          <motion.path
            key={dx}
            d={`M${BASE.x + dx * 0.25} ${BASE.y - 4}L${BASE.x + dx} 538`}
            stroke={mix(C.violet, C.plum, 55 + (i % 3) * 8)}
            strokeWidth={3}
            strokeLinecap="round"
            fill="none"
            {...draw(2.3, 0.6)}
          />
        ))}
      </g>

      {/* sombra */}
      <ellipse cx={210} cy={548} rx={118} ry={9} fill="url(#bq-shadow)" />

      {/* laço de cetim */}
      <g transform={`translate(${BASE.x} ${BASE.y + 2})`}>
        <motion.g {...pop(2.5, 0.6)}>
          {/* tiras */}
          <path d="M-5 6C-16 40-38 62-66 86L-52 92C-26 72-6 44 6 10Z" fill="url(#bq-ribbon-loop)" />
          <path d="M5 6C16 38 40 60 70 84L56 92C28 70 8 42-6 10Z" fill="url(#bq-ribbon-loop)" />
          <path d="M-5 6C-12 30-24 48-40 64" fill="none" stroke={C.plum} strokeOpacity={0.35} strokeWidth={1} />
          <path d="M5 6C12 30 26 46 44 62" fill="none" stroke={C.plum} strokeOpacity={0.35} strokeWidth={1} />
          {/* laços */}
          <path d="M-4-4C-34-40-92-34-86-4C-82 18-28 8-4 2Z" fill="url(#bq-ribbon-loop)" stroke={C.mist} strokeOpacity={0.25} strokeWidth={0.8} />
          <path d="M4-4C34-40 92-34 86-4C82 18 28 8 4 2Z" fill="url(#bq-ribbon-loop)" stroke={C.mist} strokeOpacity={0.25} strokeWidth={0.8} />
          <path d="M-8-2C-34-22-66-20-72-6C-62 4-30 0-8 2Z" fill={C.violet} fillOpacity={0.35} />
          <path d="M8-2C34-22 66-20 72-6C62 4 30 0 8 2Z" fill={C.violet} fillOpacity={0.35} />
          {/* faixa e nó */}
          <rect x={-34} y={-12} width={68} height={22} rx={6} fill="url(#bq-ribbon)" stroke={C.mist} strokeOpacity={0.25} strokeWidth={0.8} />
          <ellipse cx={0} cy={-1} rx={13} ry={12} fill="url(#bq-ribbon-loop)" stroke={C.mist} strokeOpacity={0.4} strokeWidth={0.8} />
          <path d="M-7-5C-2-9 3-9 7-5" fill="none" stroke={C.mist} strokeOpacity={0.5} strokeWidth={1} strokeLinecap="round" />
        </motion.g>
      </g>
    </svg>
  );
}
