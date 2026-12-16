"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  Download,
  Hand,
  PenTool,
  RotateCcw,
  Trash2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { SITE_CONFIG } from "@/config/proposal";

/**
 * Caminho do certificado HTML localizado em public/certified/.
 */
export const CERTIFICATE_HTML_PATH = "/certified/certificado-compromisso.html";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const MIN_ZOOM = 1;
const MAX_ZOOM = 2.4;

type NormalizedPoint = {
  /** Coordenada X normalizada (0..1) relativa ao estágio do certificado */
  nx: number;
  /** Coordenada Y normalizada (0..1) relativa ao estágio do certificado */
  ny: number;
  /** Pressão normalizada da S Pen / toque */
  pressure: number;
};

type Stroke = {
  points: NormalizedPoint[];
  isPen: boolean;
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function drawStrokesOnContext(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  strokes: readonly Stroke[],
): void {
  ctx.clearRect(0, 0, width, height);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#1d1433";
  ctx.fillStyle = "#1d1433";

  for (const stroke of strokes) {
    const pts = stroke.points;
    if (pts.length === 0) continue;

    if (pts.length === 1) {
      const p = pts[0];
      const radius = stroke.isPen ? 1.1 + p.pressure * 1.4 : 1.6;
      ctx.beginPath();
      ctx.arc(p.nx * width, p.ny * height, radius, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }

    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const next = pts[i + 1];

      const x0 = prev.nx * width;
      const y0 = prev.ny * height;
      const x1 = curr.nx * width;
      const y1 = curr.ny * height;

      const avgPressure = (prev.pressure + curr.pressure) * 0.5;
      ctx.lineWidth = stroke.isPen
        ? clamp(1.2 + avgPressure * 2.4, 1.1, 3.8)
        : 2.1;

      ctx.beginPath();
      ctx.moveTo(x0, y0);
      if (next) {
        const midX = (x1 + next.nx * width) * 0.5;
        const midY = (y1 + next.ny * height) * 0.5;
        ctx.quadraticCurveTo(x1, y1, midX, midY);
      } else {
        ctx.lineTo(x1, y1);
      }
      ctx.stroke();
    }
  }
}

export function AllianceCertificate() {
  const reduceMotion = useReducedMotion();

  const [mode, setMode] = useState<"pen" | "pan">("pen");
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [strokeCount, setStrokeCount] = useState(0);
  const [exportNote, setExportNote] = useState<string | null>(null);
  const [frameLoaded, setFrameLoaded] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const activeStrokeRef = useRef<Stroke | null>(null);
  const panStartRef = useRef<{
    x: number;
    y: number;
    panX: number;
    panY: number;
  } | null>(null);

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const cssWidth = stage.clientWidth;
    const cssHeight = stage.clientHeight;
    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const allStrokes = activeStrokeRef.current
      ? [...strokesRef.current, activeStrokeRef.current]
      : strokesRef.current;
    drawStrokesOnContext(ctx, cssWidth, cssHeight, allStrokes);
  }, []);

  useEffect(() => {
    redrawCanvas();
    const stage = stageRef.current;
    if (!stage) return;

    const observer = new ResizeObserver(() => {
      redrawCanvas();
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, [redrawCanvas]);

  const clampPan = (nextX: number, nextY: number, targetZoom: number) => {
    const stage = stageRef.current;
    if (!stage || targetZoom <= 1) return { x: 0, y: 0 };
    const maxOffsetX = (stage.clientWidth * (targetZoom - 1)) / 2;
    const maxOffsetY = (stage.clientHeight * (targetZoom - 1)) / 2;
    return {
      x: clamp(nextX, -maxOffsetX, maxOffsetX),
      y: clamp(nextY, -maxOffsetY, maxOffsetY),
    };
  };

  const applyZoom = (nextZoom: number) => {
    const clamped = clamp(nextZoom, MIN_ZOOM, MAX_ZOOM);
    setZoom(clamped);
    setPan((prev) => clampPan(prev.x, prev.y, clamped));
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const toNormalizedPoint = (
    event: ReactPointerEvent<HTMLCanvasElement>,
  ): NormalizedPoint | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const nx = clamp((event.clientX - rect.left) / rect.width, 0, 1);
    const ny = clamp((event.clientY - rect.top) / rect.height, 0, 1);
    const isPen = event.pointerType === "pen";
    const pressure =
      isPen && event.pressure > 0 ? clamp(event.pressure, 0.1, 1) : 0.5;

    return { nx, ny, pressure };
  };

  const handleStagePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (mode !== "pan" || zoom <= 1) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    panStartRef.current = {
      x: event.clientX,
      y: event.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handleStagePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (mode !== "pan" || !panStartRef.current || zoom <= 1) return;
    const dx = event.clientX - panStartRef.current.x;
    const dy = event.clientY - panStartRef.current.y;
    setPan(
      clampPan(
        panStartRef.current.panX + dx,
        panStartRef.current.panY + dy,
        zoom,
      ),
    );
  };

  const handleStagePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    panStartRef.current = null;
  };

  const handleCanvasPointerDown = (
    event: ReactPointerEvent<HTMLCanvasElement>,
  ) => {
    // S Pen sempre desenha mesmo se a barra estiver no modo navegador
    const isStylus = event.pointerType === "pen";
    if (mode !== "pen" && !isStylus) return;

    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    const pt = toNormalizedPoint(event);
    if (!pt) return;

    activeStrokeRef.current = {
      points: [pt],
      isPen: isStylus,
    };
    redrawCanvas();
  };

  const handleCanvasPointerMove = (
    event: ReactPointerEvent<HTMLCanvasElement>,
  ) => {
    if (!activeStrokeRef.current) return;
    const pt = toNormalizedPoint(event);
    if (!pt) return;

    activeStrokeRef.current.points.push(pt);
    redrawCanvas();
  };

  const finishStroke = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (!activeStrokeRef.current) return;
    strokesRef.current = [...strokesRef.current, activeStrokeRef.current];
    activeStrokeRef.current = null;
    setStrokeCount(strokesRef.current.length);
    setExportNote(null);
    redrawCanvas();
  };

  const handleUndo = () => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current = strokesRef.current.slice(0, -1);
    setStrokeCount(strokesRef.current.length);
    redrawCanvas();
  };

  const handleClear = () => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setStrokeCount(0);
    setExportNote(null);
    redrawCanvas();
  };

  const handleDownloadSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = "assinatura-certificado-compromisso.png";
      link.click();
      setExportNote("Assinatura salva em PNG com fundo transparente.");
    } catch {
      setExportNote(
        "Não foi possível exportar a assinatura neste navegador.",
      );
    }
  };

  return (
    <section
      id="certificado"
      className="experience-section devocional-book-section min-h-[100dvh] scroll-mt-0"
      aria-labelledby="certificate-heading"
    >
      <div className="grain-overlay" aria-hidden="true" />

      <div className="section-inner relative z-10 flex flex-col items-center">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE_OUT }}
          className="w-full max-w-4xl flex flex-col gap-5"
        >
          <header className="text-center">
            <p className="eyebrow uppercase tracking-[0.22em]">
              {SITE_CONFIG.coupleNames} • Documento Oficial
            </p>
            <h1
              id="certificate-heading"
              className="display-title mt-4 text-[clamp(2.25rem,5.2vw,3.9rem)] leading-[1.03] tracking-[-0.03em] text-balance"
            >
              Certificado de Compromisso
            </h1>
            <p className="body-copy mx-auto mt-3 max-w-lg text-center">
              Aproxime a S Pen ou use o modo navegar para dar zoom e assinar na
              linha do certificado.
            </p>
          </header>

          {/* Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#BCA6FF]/15 bg-[#120d1d]/85 px-3.5 py-2.5 shadow-[0_14px_38px_-14px_rgba(8,6,15,0.75),inset_0_1px_0_rgba(245,242,255,0.06)] backdrop-blur-md">
            {/* Mode Toggle: Pen vs Pan */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMode("pen")}
                aria-pressed={mode === "pen"}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 font-mono text-[0.62rem] uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                  mode === "pen"
                    ? "border-[#9671F6]/60 bg-[#6C44D9]/35 text-[#F5F2FF]"
                    : "border-[#BCA6FF]/15 bg-[#4B2E83]/20 text-[#DDD0FF] hover:text-[#F5F2FF]"
                }`}
              >
                <PenTool size={13} strokeWidth={1.6} aria-hidden="true" />
                <span>Assinar</span>
              </button>
              <button
                type="button"
                onClick={() => setMode("pan")}
                aria-pressed={mode === "pan"}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 font-mono text-[0.62rem] uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                  mode === "pan"
                    ? "border-[#9671F6]/60 bg-[#6C44D9]/35 text-[#F5F2FF]"
                    : "border-[#BCA6FF]/15 bg-[#4B2E83]/20 text-[#DDD0FF] hover:text-[#F5F2FF]"
                }`}
              >
                <Hand size={13} strokeWidth={1.6} aria-hidden="true" />
                <span>Mover</span>
              </button>
            </div>

            {/* Zoom Controls */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => applyZoom(zoom - 0.35)}
                disabled={zoom <= MIN_ZOOM}
                aria-label="Diminuir zoom"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#BCA6FF]/15 bg-[#4B2E83]/20 text-[#DDD0FF] transition-colors hover:border-[#9671F6]/45 hover:text-[#F5F2FF] active:scale-[0.95] disabled:opacity-35 cursor-pointer"
              >
                <ZoomOut size={15} />
              </button>
              <button
                type="button"
                onClick={() => applyZoom(zoom > 1 ? 1 : 1.75)}
                title={zoom > 1 ? "Voltar a 100%" : "Ampliar para 175%"}
                className="min-h-[40px] min-w-[3.4rem] rounded-full px-2 text-center font-mono text-[0.66rem] text-[#BCA6FF] tabular-nums transition-colors hover:bg-[#4B2E83]/25 cursor-pointer"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => applyZoom(zoom + 0.35)}
                disabled={zoom >= MAX_ZOOM}
                aria-label="Ampliar zoom"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#BCA6FF]/15 bg-[#4B2E83]/20 text-[#DDD0FF] transition-colors hover:border-[#9671F6]/45 hover:text-[#F5F2FF] active:scale-[0.95] disabled:opacity-35 cursor-pointer"
              >
                <ZoomIn size={15} />
              </button>
              {zoom > 1 && (
                <button
                  type="button"
                  onClick={resetView}
                  aria-label="Resetar zoom"
                  className="inline-flex h-10 items-center gap-1 rounded-full border border-[#BCA6FF]/15 bg-[#4B2E83]/20 px-3 font-mono text-[0.6rem] uppercase tracking-[0.1em] text-[#DDD0FF] hover:text-[#F5F2FF] cursor-pointer"
                >
                  <RotateCcw size={12} />
                  <span className="hidden sm:inline">100%</span>
                </button>
              )}
            </div>

            {/* Signature Actions */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleUndo}
                disabled={strokeCount === 0}
                aria-label="Desfazer último traço"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#BCA6FF]/15 bg-[#4B2E83]/20 text-[#DDD0FF] transition-colors hover:border-[#9671F6]/45 hover:text-[#F5F2FF] active:scale-[0.95] disabled:opacity-35 cursor-pointer"
              >
                <Undo2 size={15} />
              </button>
              <button
                type="button"
                onClick={handleClear}
                disabled={strokeCount === 0}
                aria-label="Limpar assinatura"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#BCA6FF]/15 bg-[#4B2E83]/20 text-[#DDD0FF] transition-colors hover:border-[#9671F6]/45 hover:text-[#F5F2FF] active:scale-[0.95] disabled:opacity-35 cursor-pointer"
              >
                <Trash2 size={15} />
              </button>
              <button
                type="button"
                onClick={handleDownloadSignature}
                disabled={strokeCount === 0}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#9671F6]/50 bg-[#6C44D9]/30 px-3.5 py-2 font-mono text-[0.6rem] uppercase tracking-[0.12em] text-[#F5F2FF] transition-colors hover:bg-[#6C44D9]/45 active:scale-[0.97] disabled:opacity-40 cursor-pointer"
              >
                <Download size={13} strokeWidth={1.6} aria-hidden="true" />
                <span>Salvar traço</span>
              </button>
            </div>
          </div>

          {/* Interactive Certificate + S Pen Canvas Viewport */}
          <div
            ref={stageRef}
            onPointerDown={handleStagePointerDown}
            onPointerMove={handleStagePointerMove}
            onPointerUp={handleStagePointerUp}
            onPointerCancel={handleStagePointerUp}
            className="relative w-full aspect-[297/210] overflow-hidden rounded-2xl border border-[#9671F6]/35 bg-[#08060f] shadow-[0_24px_70px_-16px_rgba(8,6,15,0.85),inset_0_1px_0_rgba(245,242,255,0.08)] select-none"
            style={{
              touchAction: mode === "pen" || zoom > 1 ? "none" : "pan-y",
              overscrollBehavior: "none",
            }}
          >
            {!frameLoaded && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#08060f]">
                <span
                  aria-hidden="true"
                  className="h-7 w-7 rounded-full border border-[#BCA6FF]/30 border-t-[#9671F6] animate-spin"
                />
                <span className="font-mono text-xs uppercase tracking-[0.16em] text-[#DDD0FF]">
                  Carregando certificado...
                </span>
              </div>
            )}

            <div
              className="relative h-full w-full"
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                transformOrigin: "center center",
                willChange: "transform",
              }}
            >
              <iframe
                ref={iframeRef}
                src={CERTIFICATE_HTML_PATH}
                title={`Certificado de Compromisso — ${SITE_CONFIG.coupleNames}`}
                onLoad={() => setFrameLoaded(true)}
                className="pointer-events-none h-full w-full border-0 bg-white"
              />

              <canvas
                ref={canvasRef}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={finishStroke}
                onPointerCancel={finishStroke}
                aria-label="Área de assinatura com S Pen"
                className={`absolute inset-0 h-full w-full ${
                  mode === "pen"
                    ? "cursor-crosshair"
                    : zoom > 1
                      ? "cursor-grab active:cursor-grabbing"
                      : "cursor-default"
                }`}
                style={{
                  touchAction: mode === "pen" ? "none" : "auto",
                  pointerEvents: "auto",
                }}
              />
            </div>
          </div>

          {exportNote && (
            <p
              role="status"
              className="text-center font-mono text-[0.65rem] text-[#BCA6FF]"
            >
              {exportNote}
            </p>
          )}
        </motion.div>
      </div>
    </section>
  );
}
