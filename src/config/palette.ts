/**
 * Espelho da paleta oficial (tokens de src/app/globals.css) para contextos
 * sem CSS: canvas, GSAP e metadados do navegador.
 * Mantenha em sincronia com :root em globals.css.
 */
export const PALETTE = {
  night: "#24103D",
  plum: "#4B1E7A",
  violet: "#7038A5",
  orchid: "#A56DE2",
  lavender: "#D6B6F5",
  mist: "#F3E8FF",
  /** color-mix(night 58%, black), igual a --deep. */
  deep: "#150923",
} as const;

/** Converte "#RRGGBB" em rgba() com a opacidade informada (0 a 1). */
export function withAlpha(hex: string, alpha: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}
