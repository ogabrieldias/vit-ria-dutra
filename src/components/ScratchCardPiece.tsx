"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type TouchEvent as ReactTouchEvent,
} from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Lock, Sparkles } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useScratchProgress } from "@/context/ScratchProgressContext";
import { PALETTE, withAlpha } from "@/config/palette";
import { ScratchFlakes, type ScratchFlakesHandle } from "@/components/scratch-flakes";
import {
  playFinalReveal,
  playScratchTick,
  playStepUnlock,
  unlockAudioContext,
} from "@/utils/scratchSound";

gsap.registerPlugin(useGSAP);

export const IMAGE_SRC = "/image-scrape.jpeg";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const SCRATCH_THRESHOLD = 0.65;
const CHECK_INTERVAL_MS = 120;
const PIXEL_SAMPLE_STRIDE = 8;

export type ScratchCardPieceProps = {
  stepId: string;
  index: number;
  totalPieces?: number;
  columns?: number;
  rows?: number;
  label?: string;
  imageSrc?: string;
  className?: string;
  onReveal?: (stepId: string) => void;
};

type Point = { x: number; y: number; time: number };

/** Mistura duas cores #RRGGBB (t de 0 a 1) e devolve rgb(). */
function mixHex(a: string, b: string, t: number): string {
  const pa = Number.parseInt(a.slice(1), 16);
  const pb = Number.parseInt(b.slice(1), 16);
  const ch = (shift: number) =>
    Math.round(((pa >> shift) & 255) * (1 - t) + ((pb >> shift) & 255) * t);
  return `rgb(${ch(16)}, ${ch(8)}, ${ch(0)})`;
}

/**
 * Película metálica lavanda: base em degradê, escovado fino, guilhochê
 * (rosácea gravada), moldura impressa, faixa de brilho e grão.
 * Toda a pintura é sobreposta a uma base opaca, então o canal alfa continua
 * em 255 e a contagem de área raspada não muda.
 */
function drawMetallicSurface(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): void {
  ctx.save();
  ctx.globalCompositeOperation = "source-over";

  // 1. Base: folha de alumínio em violeta e lavanda
  const base = ctx.createLinearGradient(0, 0, width, height);
  base.addColorStop(0, mixHex(PALETTE.plum, PALETTE.violet, 0.55));
  base.addColorStop(0.24, PALETTE.violet);
  base.addColorStop(0.46, mixHex(PALETTE.orchid, PALETTE.lavender, 0.3));
  base.addColorStop(0.62, PALETTE.orchid);
  base.addColorStop(0.84, mixHex(PALETTE.violet, PALETTE.plum, 0.45));
  base.addColorStop(1, PALETTE.plum);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);

  // 2. Escovado: filetes horizontais de brilho irregular (determinístico)
  for (let y = 0; y < height; y += 1.5) {
    const n = Math.abs(Math.sin(y * 12.9898) * 43758.5453) % 1;
    ctx.fillStyle =
      n > 0.5 ? withAlpha(PALETTE.mist, n * 0.035) : withAlpha(PALETTE.deep, (1 - n) * 0.04);
    ctx.fillRect(0, y, width, 1);
  }

  // 3. Guilhochê: rosácea fina gravada no centro
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(width, height) * 0.44;
  ctx.lineWidth = 0.7;
  ctx.strokeStyle = withAlpha(PALETTE.mist, 0.1);
  for (let k = 0; k < 24; k++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((k * Math.PI) / 24);
    ctx.beginPath();
    ctx.ellipse(0, 0, radius, radius * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.strokeStyle = withAlpha(PALETTE.deep, 0.16);
  for (const r of [radius * 0.26, radius * 0.5]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 4. Moldura impressa
  ctx.lineWidth = 1;
  ctx.strokeStyle = withAlpha(PALETTE.mist, 0.3);
  ctx.strokeRect(8.5, 8.5, width - 17, height - 17);
  ctx.strokeStyle = withAlpha(PALETTE.mist, 0.12);
  ctx.strokeRect(12.5, 12.5, width - 25, height - 25);

  // 5. Faixa de brilho diagonal e vinheta suave
  const band = ctx.createLinearGradient(0, 0, width, height);
  band.addColorStop(0.32, withAlpha(PALETTE.mist, 0));
  band.addColorStop(0.45, withAlpha(PALETTE.mist, 0.26));
  band.addColorStop(0.52, withAlpha(PALETTE.mist, 0.08));
  band.addColorStop(0.62, withAlpha(PALETTE.mist, 0));
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, width, height);

  const vignette = ctx.createRadialGradient(cx, cy, Math.min(width, height) * 0.25, cx, cy, Math.max(width, height) * 0.75);
  vignette.addColorStop(0, withAlpha(PALETTE.deep, 0));
  vignette.addColorStop(1, withAlpha(PALETTE.deep, 0.34));
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  // 6. Grão fino
  const specks = Math.floor((width * height) / 45);
  for (let i = 0; i < specks; i++) {
    const light = Math.random() > 0.45;
    ctx.fillStyle = light
      ? withAlpha(PALETTE.mist, 0.05 + Math.random() * 0.09)
      : withAlpha(PALETTE.deep, 0.05 + Math.random() * 0.08);
    ctx.fillRect(Math.random() * width, Math.random() * height, 1, 1);
  }

  ctx.restore();
}

export function ScratchCardPiece({
  stepId,
  index,
  totalPieces = 4,
  columns = 2,
  rows,
  label,
  imageSrc = IMAGE_SRC,
  className = "",
  onReveal,
}: ScratchCardPieceProps) {
  const reduceMotion = useReducedMotion();
  const {
    steps,
    completedCount,
    isStepUnlocked,
    isStepCompleted,
    completeStep,
  } = useScratchProgress();

  const isUnlocked = isStepUnlocked(stepId);
  const isCompleted = isStepCompleted(stepId);

  const stepLabel =
    steps.find((step) => step.id === stepId)?.label ??
    label ??
    `Parte ${String(index + 1).padStart(2, "0")}`;

  const cols = Math.max(1, columns);
  const computedRows = rows ?? Math.max(1, Math.ceil(totalPieces / cols));
  const col = index % cols;
  const row = Math.floor(index / cols);

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const lightRef = useRef<HTMLDivElement>(null);
  const flakesRef = useRef<ScratchFlakesHandle>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<Point | null>(null);
  const lastCheckAtRef = useRef(0);
  const hasTriggeredCompleteRef = useRef(false);

  const [hasStartedScratching, setHasStartedScratching] = useState(false);
  const [isRevealing, setIsRevealing] = useState(false);
  const [isImageLoaded, setIsImageLoaded] = useState(false);

  // Reset completion guard if global progress is reset externally
  useEffect(() => {
    if (!isCompleted) {
      hasTriggeredCompleteRef.current = false;
    }
  }, [isCompleted]);

  useGSAP(
    () => {
      if (!isRevealing) return;

      const canvas = canvasRef.current;
      const glow = glowRef.current;
      const container = containerRef.current;

      const isLastRemainingPiece =
        steps.length > 0 && completedCount >= steps.length - 1;

      playStepUnlock();
      if (isLastRemainingPiece) {
        window.setTimeout(() => {
          playFinalReveal();
        }, 220);
      }

      const tl = gsap.timeline({
        onComplete: () => {
          setIsRevealing(false);
          completeStep(stepId);
          onReveal?.(stepId);
        },
      });

      if (canvas) {
        tl.to(canvas, {
          autoAlpha: 0,
          scale: reduceMotion ? 1 : 1.03,
          duration: reduceMotion ? 0.2 : 0.44,
          ease: "power2.out",
        });
      }

      if (glow && !reduceMotion) {
        tl.fromTo(
          glow,
          { autoAlpha: 0, scale: 0.96 },
          {
            autoAlpha: 0.9,
            scale: 1,
            duration: 0.26,
            ease: "power2.out",
            yoyo: true,
            repeat: 1,
          },
          "<0.08",
        );
      }

      if (container && !reduceMotion) {
        tl.fromTo(
          container,
          { scale: 1 },
          {
            scale: 1.018,
            duration: 0.22,
            ease: "power2.out",
            yoyo: true,
            repeat: 1,
          },
          "<",
        );
      }
    },
    { scope: containerRef, dependencies: [isRevealing] },
  );

  // Initialize and resize responsive HiDPI canvas when piece is unlocked & uncompleted
  useEffect(() => {
    if (!isUnlocked || isCompleted) return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const setupCanvas = () => {
      if (hasTriggeredCompleteRef.current) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);

      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawMetallicSurface(ctx, rect.width, rect.height);
      gsap.set(canvas, { autoAlpha: 1, scale: 1 });
    };

    setupCanvas();

    const observer = new ResizeObserver(() => {
      setupCanvas();
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
    };
  }, [isUnlocked, isCompleted]);

  const checkScratchedProgress = useCallback(() => {
    if (hasTriggeredCompleteRef.current) return;

    const now = performance.now();
    if (now - lastCheckAtRef.current < CHECK_INTERVAL_MS) return;
    lastCheckAtRef.current = now;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    const { width, height } = canvas;
    if (width === 0 || height === 0) return;

    const pixels = ctx.getImageData(0, 0, width, height).data;
    let cleared = 0;
    let sampled = 0;

    for (let i = 3; i < pixels.length; i += 4 * PIXEL_SAMPLE_STRIDE) {
      sampled++;
      if (pixels[i] < 40) {
        cleared++;
      }
    }

    if (sampled > 0 && cleared / sampled >= SCRATCH_THRESHOLD) {
      hasTriggeredCompleteRef.current = true;
      isDrawingRef.current = false;
      setIsRevealing(true);
    }
  }, []);

  const scratchAt = useCallback(
    (clientX: number, clientY: number) => {
      if (!isUnlocked || isCompleted || hasTriggeredCompleteRef.current) return;
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const now = performance.now();

      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;

      if (!hasStartedScratching) {
        setHasStartedScratching(true);
      }

      const prev = lastPointRef.current;
      let flakeSpeed = 0.45;
      const brushRadius = Math.max(18, Math.min(rect.width, rect.height) * 0.12);

      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = brushRadius * 2;

      if (prev) {
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(x, y);
        ctx.stroke();

        const dt = Math.max(1, now - prev.time);
        const dist = Math.hypot(x - prev.x, y - prev.y);
        const velocity = Math.min(1, dist / (dt * 1.4));
        flakeSpeed = velocity;
        if (dist > 2) {
          playScratchTick(velocity);
        }
      } else {
        ctx.beginPath();
        ctx.arc(x, y, brushRadius, 0, Math.PI * 2);
        ctx.fill();
        playScratchTick(0.45);
      }

      ctx.restore();
      flakesRef.current?.emit(x, y, flakeSpeed);
      lastPointRef.current = { x, y, time: now };
      checkScratchedProgress();
    },
    [
      isUnlocked,
      isCompleted,
      hasStartedScratching,
      checkScratchedProgress,
    ],
  );

  /** Luz suave que acompanha o ponteiro sobre a película (puramente visual). */
  const moveLight = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const light = lightRef.current;
    const canvas = canvasRef.current;
    if (!light || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    light.style.setProperty("--lx", `${event.clientX - rect.left}px`);
    light.style.setProperty("--ly", `${event.clientY - rect.top}px`);
    light.style.opacity = "1";
  };

  const hideLight = () => {
    if (lightRef.current) lightRef.current.style.opacity = "0";
  };

  const handleMouseDown = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    if (!isUnlocked || isCompleted || hasTriggeredCompleteRef.current) return;
    void unlockAudioContext();
    isDrawingRef.current = true;
    lastPointRef.current = null;
    scratchAt(event.clientX, event.clientY);
  };

  const handleMouseMove = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    scratchAt(event.clientX, event.clientY);
  };

  const endScratch = () => {
    isDrawingRef.current = false;
    lastPointRef.current = null;
    checkScratchedProgress();
  };

  const handleTouchStart = (event: ReactTouchEvent<HTMLCanvasElement>) => {
    if (!isUnlocked || isCompleted || hasTriggeredCompleteRef.current) return;
    void unlockAudioContext();
    const touch = event.touches[0];
    if (!touch) return;
    isDrawingRef.current = true;
    lastPointRef.current = null;
    scratchAt(touch.clientX, touch.clientY);
  };

  const handleTouchMove = (event: ReactTouchEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const touch = event.touches[0];
    if (!touch) return;
    scratchAt(touch.clientX, touch.clientY);
  };

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden rounded-xl border bg-surface select-none transition-[border-color,box-shadow] duration-300 ${
        isUnlocked && !isCompleted
          ? "border-orchid/45 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--lavender)_20%,transparent),0_12px_28px_-12px_color-mix(in_srgb,var(--plum)_65%,transparent)]"
          : "border-lavender/15 shadow-[inset_0_1px_0_color-mix(in_srgb,var(--mist)_5%,transparent)]"
      } ${className}`.trim()}
      style={{ willChange: "transform" }}
    >
      {/* Subtle loading state while photo decodes */}
      {!isImageLoaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-surface via-plum/25 to-deep"
        />
      )}

      {/* Proportional slice of the full surprise image */}
      <div
        className="pointer-events-none absolute top-0 left-0 select-none"
        style={{
          width: `${cols * 100}%`,
          height: `${computedRows * 100}%`,
          transform: `translate3d(-${(col / cols) * 100}%, -${(row / computedRows) * 100}%, 0)`,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageSrc}
          alt={`Peça ${index + 1} da foto surpresa`}
          draggable={false}
          onLoad={() => setIsImageLoaded(true)}
          className={`h-full w-full object-cover transition-opacity duration-300 ${
            isImageLoaded ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>

      {/* Subtle violet pulse overlay shown upon reveal */}
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--lavender) 44%, transparent), color-mix(in srgb, var(--violet) 18%, transparent) 55%, transparent 80%)",
          willChange: "transform, opacity",
        }}
      />

      {/* Interactive Scratch Canvas when unlocked and not yet completed */}
      {isUnlocked && !isCompleted && (
        <div className="absolute inset-0">
          <canvas
            ref={canvasRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={endScratch}
            onMouseLeave={endScratch}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={endScratch}
            onTouchCancel={endScratch}
            onPointerMove={moveLight}
            onPointerLeave={hideLight}
            onPointerUp={(event) => {
              if (event.pointerType !== "mouse") hideLight();
            }}
            onPointerCancel={hideLight}
            aria-label={`${stepLabel}: raspe para revelar esta parte`}
            className="block h-full w-full cursor-crosshair touch-none"
            style={{ touchAction: "none", willChange: "transform, opacity" }}
          />

          <div
            ref={lightRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-0 mix-blend-soft-light transition-opacity duration-300"
            style={{
              background:
                "radial-gradient(circle 120px at var(--lx, 50%) var(--ly, 50%), color-mix(in srgb, var(--mist) 60%, transparent), transparent 70%)",
            }}
          />

          {!hasStartedScratching && !reduceMotion && (
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-mist/30 to-transparent"
              style={{ skewX: -12 }}
              initial={{ x: "-160%" }}
              animate={{ x: ["-160%", "420%"] }}
              transition={{
                duration: 1.5,
                ease: "easeInOut",
                repeat: Infinity,
                repeatDelay: 4.2,
                delay: 0.8 + index * 0.35,
              }}
            />
          )}

          <ScratchFlakes
            ref={flakesRef}
            className="pointer-events-none absolute inset-0 h-full w-full"
          />

          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2.5 left-3 font-mono text-[0.65rem] tracking-[0.14em] text-mist/75"
          >
            {String(index + 1).padStart(2, "0")}
          </span>

          <AnimatePresence>
            {!hasStartedScratching && (
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.22, ease: EASE_OUT }}
                className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-center"
              >
                <span className="inline-flex items-center gap-1.5 rounded-full border border-lavender/35 bg-deep/82 px-3 py-1.5 font-mono text-[0.65rem] uppercase tracking-[0.14em] text-mist shadow-[0_8px_20px_color-mix(in_srgb,var(--deep)_45%,transparent)] backdrop-blur-sm">
                  <Sparkles size={12} strokeWidth={1.6} aria-hidden="true" className="text-lavender" />
                  Raspe aqui
                </span>
                <span className="rounded-full bg-plum/85 px-2.5 py-0.5 font-mono text-[0.58rem] font-medium uppercase tracking-[0.12em] text-mist">
                  {stepLabel}
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Locked overlay until corresponding gift NFC tag is scanned */}
      <AnimatePresence>
        {!isUnlocked && (
          <motion.div
            key="locked-overlay"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.28, ease: EASE_OUT }}
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1.5 px-2 text-center sm:gap-2 sm:px-3"
            style={{
              background:
                "linear-gradient(155deg, color-mix(in srgb, var(--plum) 62%, var(--deep)), var(--deep) 88%)",
            }}
          >
            {/* trama de papel de presente */}
            <span
              aria-hidden="true"
              className="absolute inset-0 opacity-70"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(135deg, transparent 0 7px, color-mix(in srgb, var(--lavender) 6%, transparent) 7px 8px)",
              }}
            />
            <span aria-hidden="true" className="absolute inset-[7px] rounded-[0.6rem] border border-lavender/12" />
            <span
              aria-hidden="true"
              className="absolute top-2.5 left-3 font-mono text-[0.65rem] tracking-[0.14em] text-mist/45"
            >
              {String(index + 1).padStart(2, "0")}
            </span>

            {/* selo */}
            <motion.span
              initial={reduceMotion ? false : { scale: 0.92 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", duration: 0.4, bounce: 0 }}
              className="relative inline-flex h-9 w-9 items-center sm:h-11 sm:w-11 justify-center rounded-full border border-lavender/35 text-mist shadow-[inset_0_1px_0_color-mix(in_srgb,var(--mist)_30%,transparent),0_6px_14px_color-mix(in_srgb,var(--deep)_55%,transparent)]"
              style={{
                background:
                  "radial-gradient(circle at 35% 28%, color-mix(in srgb, var(--orchid) 70%, var(--mist)), var(--violet) 55%, var(--plum))",
              }}
              aria-hidden="true"
            >
              <span className="absolute inset-[4px] rounded-full border border-mist/25" />
              <Lock size={14} strokeWidth={1.5} />
            </motion.span>
            <span className="relative font-mono text-[0.64rem] uppercase tracking-[0.15em] text-lavender">
              Bloqueado
            </span>
            <span className="relative text-[0.62rem] leading-snug whitespace-nowrap text-muted/80 sm:text-[0.7rem]">
              Aguardando próxima etapa
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
