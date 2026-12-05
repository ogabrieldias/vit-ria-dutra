"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { Download, Eraser, Eye, PenTool } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

/**
 * Caminho do arquivo HTML do certificado em public/certified/.
 * Ajuste esta constante caso o arquivo tenha outra extensão ou seja servido sem extensão.
 */
export const CERTIFICATE_HTML_PATH = "/certified/certificado-compromisso.html";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

// Dimensões A4 paisagem (297mm × 210mm) em 96 DPI
const CERT_WIDTH_PX = 1122.52;
const CERT_HEIGHT_PX = 793.7;

type StrokePoint = {
  nx: number;
  ny: number;
  pressure: number;
  tilt: number;
};

type Stroke = StrokePoint[];

function injectIframeResetStyles(rawHtml: string): string {
  const overrideStyle = `<style id="ag-embed-reset">
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      width: 297mm !important;
      height: 210mm !important;
      overflow: hidden !important;
      background: #0A0A0B !important;
      display: block !important;
    }
    .page {
      margin: 0 !important;
    }
  </style>`;

  if (rawHtml.includes("</head>")) {
    return rawHtml.replace("</head>", `${overrideStyle}</head>`);
  }
  return `${overrideStyle}${rawHtml}`;
}

function drawInkStrokes(
  ctx: CanvasRenderingContext2D,
  strokes: readonly Stroke[],
  width: number,
  height: number,
): void {
  if (width <= 0 || height <= 0) return;

  const baseWidth = Math.max(1.5, width * 0.0023);
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const stroke of strokes) {
    if (stroke.length === 0) continue;

    if (stroke.length === 1) {
      const pt = stroke[0];
      const radius = (baseWidth * (0.5 + pt.pressure * 1.1 + pt.tilt * 0.3)) / 2;
      ctx.fillStyle = "rgba(240, 216, 168, 0.96)";
      ctx.beginPath();
      ctx.arc(pt.nx * width, pt.ny * height, radius, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }

    for (let i = 1; i < stroke.length; i++) {
      const prev = stroke[i - 1];
      const curr = stroke[i];
      const next = stroke[i + 1] ?? curr;

      const x0 = prev.nx * width;
      const y0 = prev.ny * height;
      const x1 = curr.nx * width;
      const y1 = curr.ny * height;
      const midX = (x1 + next.nx * width) / 2;
      const midY = (y1 + next.ny * height) / 2;

      const dynamicWidth =
        baseWidth * (0.45 + curr.pressure * 1.15 + curr.tilt * 0.35);
      const alpha = Math.min(1, 0.86 + curr.pressure * 0.14);

      ctx.strokeStyle = `rgba(240, 216, 168, ${alpha.toFixed(2)})`;
      ctx.lineWidth = dynamicWidth;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x1, y1, midX, midY);
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function AllianceCertificate() {
  const reduceMotion = useReducedMotion();

  const [rawHtml, setRawHtml] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mode, setMode] = useState<"draw" | "view">("draw");
  const [hasSignature, setHasSignature] = useState(false);
  const [isPenActive, setIsPenActive] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [scale, setScale] = useState(1);

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const activeStrokeRef = useRef<Stroke | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const activePointerTypeRef = useRef<string | null>(null);
  const lastPenEventAtRef = useRef(0);
  const sizeRef = useRef({ width: 0, height: 0 });

  useEffect(() => {
    const controller = new AbortController();

    fetch(CERTIFICATE_HTML_PATH, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return res.text();
      })
      .then((html) => {
        setRawHtml(html);
        setLoadError(null);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setLoadError(
          `Não foi possível carregar o certificado em "${CERTIFICATE_HTML_PATH}". Verifique o arquivo na pasta public/certified/.`,
        );
      });

    return () => controller.abort();
  }, []);

  const iframeSrcDoc = useMemo(() => {
    if (!rawHtml) return undefined;
    return injectIframeResetStyles(rawHtml);
  }, [rawHtml]);

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height } = sizeRef.current;
    ctx.clearRect(0, 0, width, height);
    drawInkStrokes(ctx, strokesRef.current, width, height);
  }, []);

  // Keep iframe scale and HiDPI canvas synchronized across resizes & orientation changes
  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const updateStageGeometry = () => {
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      setScale(rect.width / CERT_WIDTH_PX);

      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);

      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      sizeRef.current = { width: rect.width, height: rect.height };
      redrawCanvas();
    };

    updateStageGeometry();
    const observer = new ResizeObserver(updateStageGeometry);
    observer.observe(stage);

    return () => observer.disconnect();
  }, [redrawCanvas]);

  const extractPoint = (event: ReactPointerEvent<HTMLCanvasElement>): StrokePoint | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const nx = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const ny = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    const isPen = event.pointerType === "pen";
    const pressure = isPen
      ? event.pressure > 0
        ? event.pressure
        : 0.55
      : 0.5;
    const tilt = isPen
      ? Math.min(1, Math.hypot(event.tiltX || 0, event.tiltY || 0) / 60)
      : 0;

    return { nx, ny, pressure, tilt };
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (mode !== "draw") return;

    const now = performance.now();
    // Palm rejection: ignore accidental touch while using S Pen
    if (
      event.pointerType === "touch" &&
      (activePointerTypeRef.current === "pen" ||
        now - lastPenEventAtRef.current < 450)
    ) {
      return;
    }

    if (event.pointerType === "pen") {
      lastPenEventAtRef.current = now;
      setIsPenActive(true);
    }

    if (activePointerIdRef.current !== null) return;

    const pt = extractPoint(event);
    if (!pt) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);

    activePointerIdRef.current = event.pointerId;
    activePointerTypeRef.current = event.pointerType;

    const newStroke: Stroke = [pt];
    activeStrokeRef.current = newStroke;
    strokesRef.current.push(newStroke);

    setExportNotice(null);
    if (!hasSignature) setHasSignature(true);
    redrawCanvas();
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (mode !== "draw") return;
    if (event.pointerId !== activePointerIdRef.current) return;
    if (!activeStrokeRef.current) return;

    if (event.pointerType === "pen") {
      lastPenEventAtRef.current = performance.now();
    }

    event.preventDefault();

    const nativeEvents = event.nativeEvent.getCoalescedEvents?.() ?? [
      event.nativeEvent,
    ];
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    for (const coalesced of nativeEvents) {
      const nx = Math.min(1, Math.max(0, (coalesced.clientX - rect.left) / rect.width));
      const ny = Math.min(1, Math.max(0, (coalesced.clientY - rect.top) / rect.height));
      const isPen = coalesced.pointerType === "pen";
      const pressure = isPen
        ? coalesced.pressure > 0
          ? coalesced.pressure
          : 0.55
        : 0.5;
      const tilt = isPen
        ? Math.min(1, Math.hypot(coalesced.tiltX || 0, coalesced.tiltY || 0) / 60)
        : 0;

      activeStrokeRef.current.push({ nx, ny, pressure, tilt });
    }

    redrawCanvas();
  };

  const finishStroke = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (event.pointerId !== activePointerIdRef.current) return;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    activePointerIdRef.current = null;
    activePointerTypeRef.current = null;
    activeStrokeRef.current = null;
  };

  const handleClear = () => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setHasSignature(false);
    setExportNotice(null);
    redrawCanvas();
  };

  const triggerPngDownload = (dataUrl: string, filename: string) => {
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleDownload = async () => {
    setExportNotice(null);

    const exportWidth = Math.round(CERT_WIDTH_PX * 2);
    const exportHeight = Math.round(CERT_HEIGHT_PX * 2);
    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = exportWidth;
    exportCanvas.height = exportHeight;
    const ctx = exportCanvas.getContext("2d");

    if (!ctx) return;

    // Attempt full certificate + signature export via self-contained SVG foreignObject
    if (iframeSrcDoc) {
      try {
        const sanitizedBodyMatch = iframeSrcDoc.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
        const styleMatches = [...iframeSrcDoc.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)]
          .map((m) => m[0])
          .join("\n");

        const bodyInner = sanitizedBodyMatch ? sanitizedBodyMatch[1] : iframeSrcDoc;
        const svgMarkup = `
          <svg xmlns="http://www.w3.org/2000/svg" width="${CERT_WIDTH_PX}" height="${CERT_HEIGHT_PX}">
            <foreignObject width="100%" height="100%">
              <div xmlns="http://www.w3.org/1999/xhtml">
                ${styleMatches}
                ${bodyInner}
              </div>
            </foreignObject>
          </svg>
        `;

        const svgBlob = new Blob([svgMarkup], {
          type: "image/svg+xml;charset=utf-8",
        });
        const svgUrl = URL.createObjectURL(svgBlob);

        const loadedImage = await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error("SVG render blocked"));
          img.src = svgUrl;
        });

        ctx.drawImage(loadedImage, 0, 0, exportWidth, exportHeight);
        URL.revokeObjectURL(svgUrl);

        drawInkStrokes(ctx, strokesRef.current, exportWidth, exportHeight);

        const combinedDataUrl = exportCanvas.toDataURL("image/png");
        triggerPngDownload(combinedDataUrl, "certificado-compromisso-assinado.png");
        return;
      } catch {
        // Fallback below if browser blocks canvas export (SecurityError / cross-origin asset)
      }
    }

    // Fallback: export transparent signature layer if full HTML export was blocked
    try {
      ctx.clearRect(0, 0, exportWidth, exportHeight);
      drawInkStrokes(ctx, strokesRef.current, exportWidth, exportHeight);
      const signatureUrl = exportCanvas.toDataURL("image/png");
      triggerPngDownload(signatureUrl, "assinatura-certificado.png");
      setExportNotice(
        "Exportação combinada bloqueada por restrição de segurança/cross-origin do navegador. A camada da assinatura foi baixada separadamente.",
      );
    } catch {
      setExportNotice(
        "Não foi possível exportar a imagem neste navegador devido a restrições de cross-origin.",
      );
    }
  };

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.12, ease: EASE_OUT }}
      className="mt-8 w-full max-w-5xl mx-auto flex flex-col gap-4"
    >
      {/* Discreet Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#17131d]/80 px-4 py-2.5 backdrop-blur-md">
        <div className="flex items-center gap-2.5 text-left">
          <span className="inline-flex h-2 w-2 rounded-full bg-[#D4AF37]" aria-hidden="true" />
          <span className="font-mono text-[0.65rem] uppercase tracking-[0.14em] text-[#E5CC9D]">
            {mode === "draw"
              ? isPenActive
                ? "Modo S Pen ativo • Assinem abaixo"
                : "Modo Caneta • Assinem sobre as linhas"
              : "Modo Visualização"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <motion.button
            type="button"
            onClick={() => setMode((prev) => (prev === "draw" ? "view" : "draw"))}
            whileTap={reduceMotion ? undefined : { scale: 0.96 }}
            transition={{ type: "spring", duration: 0.3, bounce: 0 }}
            aria-pressed={mode === "draw"}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 font-mono text-[0.62rem] uppercase tracking-[0.12em] text-[#f4f0eb] transition-colors hover:border-amber-500/35 hover:text-[#E5CC9D] cursor-pointer"
          >
            {mode === "draw" ? (
              <>
                <Eye size={13} strokeWidth={1.5} aria-hidden="true" />
                <span>Visualizar</span>
              </>
            ) : (
              <>
                <PenTool size={13} strokeWidth={1.5} aria-hidden="true" />
                <span>Assinar</span>
              </>
            )}
          </motion.button>

          <motion.button
            type="button"
            onClick={handleClear}
            disabled={!hasSignature}
            whileTap={reduceMotion || !hasSignature ? undefined : { scale: 0.96 }}
            transition={{ type: "spring", duration: 0.3, bounce: 0 }}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 font-mono text-[0.62rem] uppercase tracking-[0.12em] text-[#b9b1bb] transition-colors hover:border-amber-500/35 hover:text-[#f4f0eb] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <Eraser size={13} strokeWidth={1.5} aria-hidden="true" />
            <span>Limpar</span>
          </motion.button>

          <motion.button
            type="button"
            onClick={handleDownload}
            disabled={!rawHtml}
            whileTap={reduceMotion ? undefined : { scale: 0.96 }}
            transition={{ type: "spring", duration: 0.3, bounce: 0 }}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-amber-500/45 bg-amber-500/15 px-3.5 py-1.5 font-mono text-[0.62rem] uppercase tracking-[0.12em] text-[#E5CC9D] transition-colors hover:bg-amber-500/25 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <Download size={13} strokeWidth={1.6} aria-hidden="true" />
            <span>Salvar PNG</span>
          </motion.button>
        </div>
      </div>

      {/* Certificate Stage + S Pen Overlay Canvas */}
      <div
        ref={stageRef}
        className="relative w-full aspect-[297/210] overflow-hidden rounded-2xl border border-amber-500/25 bg-[#0A0A0B] shadow-[0_24px_70px_-16px_rgba(0,0,0,0.75)] select-none"
        style={
          mode === "draw"
            ? { touchAction: "none", overscrollBehavior: "none" }
            : undefined
        }
      >
        {loadError ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-6 text-center">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#E5CC9D]">
              Certificado não encontrado
            </p>
            <p className="max-w-md text-xs leading-relaxed text-[#b9b1bb]">
              {loadError}
            </p>
          </div>
        ) : iframeSrcDoc ? (
          <iframe
            title="Certificado de Compromisso"
            srcDoc={iframeSrcDoc}
            className="pointer-events-none block border-0"
            style={{
              width: `${CERT_WIDTH_PX}px`,
              height: `${CERT_HEIGHT_PX}px`,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
            }}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <span className="font-mono text-xs uppercase tracking-[0.16em] text-[#b9b1bb]">
              Carregando certificado...
            </span>
          </div>
        )}

        {/* Transparent HiDPI Signature Layer optimized for Galaxy S24 Ultra S Pen */}
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          aria-label="Área de assinatura com S Pen ou toque sobre o certificado"
          className={`absolute inset-0 z-10 block h-full w-full ${
            mode === "draw"
              ? "pointer-events-auto cursor-crosshair touch-none"
              : "pointer-events-none"
          }`}
          style={
            mode === "draw"
              ? { touchAction: "none", overscrollBehavior: "none" }
              : { touchAction: "auto" }
          }
        />
      </div>

      <AnimatePresence>
        {exportNotice && (
          <motion.p
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: EASE_OUT }}
            role="status"
            className="text-center text-xs text-[#E5CC9D]/90"
          >
            {exportNotice}
          </motion.p>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
