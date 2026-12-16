"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { RotateCcw, Sparkles, Volume2, VolumeX } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { ScratchCardPiece, IMAGE_SRC } from "@/components/ScratchCardPiece";
import { useScratchProgress } from "@/context/ScratchProgressContext";
import { initScratchAudio, isMuted, toggleMuted } from "@/utils/scratchSound";

gsap.registerPlugin(useGSAP);

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

export type ScratchPuzzleBoardProps = {
  columns?: number;
  imageSrc?: string;
  aspectClassName?: string;
  className?: string;
};

/**
 * Responsive progressive scratch-off puzzle board.
 * Renders sequential ScratchCardPiece tiles, initializes Web Audio safely,
 * provides discreet status/mute/reset controls, and fuses the tiles into
 * a single continuous framed image with GSAP once all steps complete.
 */
export function ScratchPuzzleBoard({
  columns = 2,
  imageSrc = IMAGE_SRC,
  aspectClassName = "aspect-[4/3] sm:aspect-[16/11]",
  className = "",
}: ScratchPuzzleBoardProps) {
  const reduceMotion = useReducedMotion();
  const {
    steps,
    unlockedCount,
    completedCount,
    isAllCompleted,
    resetProgress,
  } = useScratchProgress();

  const [muted, setMutedState] = useState<boolean>(() => isMuted());
  const [confirmingReset, setConfirmingReset] = useState(false);

  const boardRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const frameGlowRef = useRef<HTMLDivElement>(null);
  const shimmerSweepRef = useRef<HTMLDivElement>(null);
  const resetConfirmTimerRef = useRef<number | null>(null);

  const cols = Math.max(1, columns);
  const rows = Math.max(1, Math.ceil(steps.length / cols));

  useEffect(() => {
    const cleanupAudio = initScratchAudio();
    return () => {
      cleanupAudio();
      if (resetConfirmTimerRef.current) {
        window.clearTimeout(resetConfirmTimerRef.current);
      }
    };
  }, []);

  // GSAP fusion timeline: removes gaps & inner borders when all steps complete,
  // and automatically reverts inline styles via revertOnUpdate on resetProgress()
  useGSAP(
    () => {
      if (!isAllCompleted) return;

      const grid = gridRef.current;
      const frame = frameRef.current;
      const glow = frameGlowRef.current;
      const sweep = shimmerSweepRef.current;
      const pieces = gsap.utils.toArray<HTMLElement>(".scratch-piece-tile");

      const tl = gsap.timeline({
        defaults: { ease: "power3.inOut" },
      });

      if (grid) {
        tl.to(grid, {
          gap: "0px",
          duration: reduceMotion ? 0.15 : 0.65,
        });
      }

      if (pieces.length > 0) {
        tl.to(
          pieces,
          {
            borderRadius: "0px",
            borderColor: "transparent",
            duration: reduceMotion ? 0.15 : 0.55,
          },
          "<",
        );
      }

      if (frame) {
        tl.to(
          frame,
          {
            borderColor: "rgba(150, 113, 246, 0.55)",
            boxShadow: "0 28px 80px -16px rgba(108, 68, 217, 0.34)",
            scale: reduceMotion ? 1 : 1.012,
            duration: reduceMotion ? 0.2 : 0.6,
            ease: "power2.out",
          },
          "<0.12",
        );

        if (!reduceMotion) {
          tl.to(frame, {
            scale: 1,
            duration: 0.45,
            ease: "power2.out",
          });
        }
      }

      if (glow) {
        tl.fromTo(
          glow,
          { autoAlpha: 0 },
          {
            autoAlpha: 1,
            duration: reduceMotion ? 0.2 : 0.7,
            ease: "power2.out",
          },
          "<",
        );
      }

      if (sweep && !reduceMotion) {
        tl.fromTo(
          sweep,
          { xPercent: -120, autoAlpha: 0 },
          {
            xPercent: 140,
            autoAlpha: 1,
            duration: 1.1,
            ease: "power2.inOut",
          },
          "<0.1",
        );
      }
    },
    {
      scope: boardRef,
      dependencies: [isAllCompleted, reduceMotion],
      revertOnUpdate: true,
    },
  );

  const handleToggleMute = () => {
    const nextMuted = toggleMuted();
    setMutedState(nextMuted);
  };

  const handleResetClick = () => {
    if (completedCount === 0 && unlockedCount === 0) return;

    if (!confirmingReset) {
      setConfirmingReset(true);
      if (resetConfirmTimerRef.current) {
        window.clearTimeout(resetConfirmTimerRef.current);
      }
      resetConfirmTimerRef.current = window.setTimeout(() => {
        setConfirmingReset(false);
      }, 3_500);
      return;
    }

    if (resetConfirmTimerRef.current) {
      window.clearTimeout(resetConfirmTimerRef.current);
      resetConfirmTimerRef.current = null;
    }
    setConfirmingReset(false);
    resetProgress();
  };

  return (
    <div
      ref={boardRef}
      className={`w-full max-w-2xl mx-auto flex flex-col gap-4 ${className}`.trim()}
    >
      {/* Discreet Status & Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#BCA6FF]/15 bg-[#120d1d]/85 px-4 py-2.5 shadow-[0_14px_38px_-14px_rgba(8,6,15,0.7),inset_0_1px_0_rgba(245,242,255,0.06)] backdrop-blur-md">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-1.5" aria-label="Progresso das etapas">
            {steps.map((step) => {
              const isReadyToScratch = step.unlocked && !step.completed;
              return (
                <motion.span
                  key={step.id}
                  layout
                  initial={false}
                  animate={{
                    width: step.completed ? 20 : isReadyToScratch ? 26 : 10,
                    opacity: step.completed || isReadyToScratch ? 1 : 0.35,
                  }}
                  transition={{ duration: 0.28, ease: EASE_OUT }}
                  className={`h-1.5 rounded-full ${
                    step.completed
                      ? "bg-[#6C44D9]"
                      : isReadyToScratch
                        ? "bg-[#BCA6FF]"
                        : "bg-[#DDD0FF]/30"
                  }`}
                  title={
                    step.unlocked
                      ? `${step.label}: ${step.completed ? "Concluída" : "Liberada"}`
                      : "Etapa bloqueada"
                  }
                />
              );
            })}
          </div>

          <span className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-[#DDD0FF] tabular-nums">
            {isAllCompleted ? (
              <span className="inline-flex items-center gap-1 text-[#BCA6FF]">
                <Sparkles size={12} strokeWidth={1.6} aria-hidden="true" />
                Completa
              </span>
            ) : (
              `${completedCount}/${steps.length} · ${unlockedCount} lib.`
            )}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <motion.button
            type="button"
            onClick={handleToggleMute}
            whileTap={reduceMotion ? undefined : { scale: 0.94 }}
            transition={{ type: "spring", duration: 0.3, bounce: 0 }}
            aria-pressed={muted}
            aria-label={muted ? "Ativar som da raspadinha" : "Silenciar som da raspadinha"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#BCA6FF]/20 bg-[#4B2E83]/20 text-[#DDD0FF] transition-colors hover:border-[#9671F6]/50 hover:text-[#F5F2FF] cursor-pointer"
          >
            {muted ? (
              <VolumeX size={14} strokeWidth={1.6} aria-hidden="true" />
            ) : (
              <Volume2 size={14} strokeWidth={1.6} aria-hidden="true" />
            )}
          </motion.button>

          <motion.button
            type="button"
            onClick={handleResetClick}
            disabled={completedCount === 0 && unlockedCount === 0}
            whileTap={reduceMotion ? undefined : { scale: 0.94 }}
            transition={{ type: "spring", duration: 0.3, bounce: 0 }}
            aria-label={
              confirmingReset
                ? "Confirmar reinício do progresso da raspadinha"
                : "Reiniciar progresso da raspadinha"
            }
            title="Reiniciar raspadinha"
            className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 font-mono text-[0.62rem] uppercase tracking-[0.1em] transition-colors disabled:opacity-40 cursor-pointer ${
              confirmingReset
                ? "border-[#9671F6]/60 bg-[#6C44D9]/30 text-[#F5F2FF]"
                : "border-[#BCA6FF]/20 bg-[#4B2E83]/20 text-[#DDD0FF] hover:border-[#9671F6]/50 hover:text-[#F5F2FF]"
            }`}
          >
            <RotateCcw size={12} strokeWidth={1.6} aria-hidden="true" />
            <span>{confirmingReset ? "Confirmar?" : "Reset"}</span>
          </motion.button>
        </div>
      </div>

      {/* Puzzle Frame & Responsive Grid */}
      <div
        ref={frameRef}
        className={`relative overflow-hidden rounded-2xl border border-[#BCA6FF]/15 bg-[#08060f] p-2 sm:p-2.5 shadow-[0_24px_70px_-18px_rgba(8,6,15,0.8),inset_0_1px_0_rgba(245,242,255,0.06)] ${aspectClassName}`.trim()}
        style={{ willChange: "transform" }}
      >
        <div
          ref={frameGlowRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 rounded-2xl opacity-0"
          style={{
            boxShadow: "inset 0 0 42px rgba(150, 113, 246, 0.22)",
          }}
        />
        <div
          ref={shimmerSweepRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-1/2 -skew-x-12 opacity-0"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, rgba(188, 166, 255, 0.22) 50%, transparent 100%)",
          }}
        />

        <div
          ref={gridRef}
          className="grid h-full w-full overflow-hidden rounded-xl"
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
            gap: "10px",
          }}
        >
          {steps.map((step, index) => (
            <ScratchCardPiece
              key={step.id}
              stepId={step.id}
              index={index}
              totalPieces={steps.length}
              columns={cols}
              rows={rows}
              label={step.label}
              imageSrc={imageSrc}
              className="scratch-piece-tile h-full w-full"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
