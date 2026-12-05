"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import {
  Download,
  Eraser,
  Maximize2,
  Minimize2,
  Move,
  PenTool,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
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
const CERT_ASPECT = CERT_WIDTH_PX / CERT_HEIGHT_PX;

const MIN_ZOOM = 1;
const MAX_ZOOM = 3.2;

type StrokePoint = {
  nx: number;
  ny: number;
  pressure: number;
  tilt: number;
};

type Stroke = StrokePoint[];

type StageDimensions = {
  viewportWidth: number;
  viewportHeight: number;
  baseWidth: number;
  baseHeight: number;
};

type ViewTransform = {
  zoom: number;
  panX: number;
  panY: number;
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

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

function clampTransform(
  next: ViewTransform,
  dims: StageDimensions,
): ViewTransform {
  const zoom = clamp(next.zoom, MIN_ZOOM, MAX_ZOOM);
  const scaledW = dims.baseWidth * zoom;
  const scaledH = dims.baseHeight * zoom;

  let panX: number;
  if (scaledW <= dims.viewportWidth) {
    panX = (dims.viewportWidth - scaledW) / 2;
  } else {
    const minX = dims.viewportWidth - scaledW;
    panX = clamp(next.panX, minX, 0);
  }

  let panY: number;
  if (scaledH <= dims.viewportHeight) {
    panY = (dims.viewportHeight - scaledH) / 2;
  } else {
    const minY = dims.viewportHeight - scaledH;
    panY = clamp(next.panY, minY, 0);
  }

  return { zoom, panX, panY };
}

export function AllianceCertificate() {
  const reduceMotion = useReducedMotion();

  const [rawHtml, setRawHtml] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mode, setMode] = useState<"draw" | "navigate">("draw");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [isPenActive, setIsPenActive] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const [dims, setDims] = useState<StageDimensions>({
    viewportWidth: 0,
    viewportHeight: 0,
    baseWidth: 0,
    baseHeight: 0,
  });
  const [view, setView] = useState<ViewTransform>({
    zoom: 1,
    panX: 0,
    panY: 0,
  });

  const viewportRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dimsRef = useRef(dims);
  const viewRef = useRef(view);

  // Drawing refs
  const strokesRef = useRef<Stroke[]>([]);
  const activeStrokeRef = useRef<Stroke | null>(null);
  const activeDrawPointerIdRef = useRef<number | null>(null);
  const activeDrawPointerTypeRef = useRef<string | null>(null);
  const lastPenEventAtRef = useRef(0);

  // Navigation (pan / pinch-to-zoom) refs
  const navPointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{
    distance: number;
    zoom: number;
    midX: number;
    midY: number;
    panX: number;
    panY: number;
  } | null>(null);
  const panStartRef = useRef<{
    x: number;
    y: number;
    panX: number;
    panY: number;
  } | null>(null);

  useEffect(() => {
    dimsRef.current = dims;
  }, [dims]);

  useEffect(() => {
    viewRef.current = view;
  }, [view]);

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

  // Lock body scroll and listen for Escape when "Apenas certificado" fullscreen is active
  useEffect(() => {
    if (!isFullscreen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsFullscreen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isFullscreen]);

  const iframeSrcDoc = useMemo(() => {
    if (!rawHtml) return undefined;
    return injectIframeResetStyles(rawHtml);
  }, [rawHtml]);

  const redrawCanvas = useCallback((baseW?: number, baseH?: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = baseW ?? dimsRef.current.baseWidth;
    const height = baseH ?? dimsRef.current.baseHeight;
    if (width <= 0 || height <= 0) return;

    ctx.clearRect(0, 0, width, height);
    drawInkStrokes(ctx, strokesRef.current, width, height);
  }, []);

  // Keep fitted A4 base dimensions & high-DPI canvas synchronized with container
  useEffect(() => {
    const viewport = viewportRef.current;
    const canvas = canvasRef.current;
    if (!viewport || !canvas) return;

    const updateGeometry = () => {
      const rect = viewport.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      let baseWidth = rect.width;
      let baseHeight = baseWidth / CERT_ASPECT;
      if (baseHeight > rect.height) {
        baseHeight = rect.height;
        baseWidth = baseHeight * CERT_ASPECT;
      }

      const nextDims: StageDimensions = {
        viewportWidth: rect.width,
        viewportHeight: rect.height,
        baseWidth,
        baseHeight,
      };
      dimsRef.current = nextDims;
      setDims(nextDims);

      // Re-clamp current zoom/pan to new viewport size
      setView((prev) => clampTransform(prev, nextDims));

      // Render backing store at crisp 2.5x resolution so zoomed strokes stay sharp
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const bufferScale = Math.max(dpr, 2.2);
      canvas.width = Math.round(baseWidth * bufferScale);
      canvas.height = Math.round(baseHeight * bufferScale);

      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.setTransform(bufferScale, 0, 0, bufferScale, 0, 0);
      }

      redrawCanvas(baseWidth, baseHeight);
    };

    const observer = new ResizeObserver(updateGeometry);
    observer.observe(viewport);

    return () => observer.disconnect();
  }, [redrawCanvas, isFullscreen]);

  const applyZoomCentered = useCallback((targetZoom: number, focusNx = 0.5, focusNy = 0.5) => {
    const currentDims = dimsRef.current;
    if (currentDims.baseWidth <= 0 || currentDims.viewportWidth <= 0) return;

    const clampedZoom = clamp(targetZoom, MIN_ZOOM, MAX_ZOOM);
    if (clampedZoom <= 1.01) {
      setView(
        clampTransform(
          {
            zoom: 1,
            panX: (currentDims.viewportWidth - currentDims.baseWidth) / 2,
            panY: (currentDims.viewportHeight - currentDims.baseHeight) / 2,
          },
          currentDims,
        ),
      );
      return;
    }

    const panX =
      currentDims.viewportWidth / 2 - focusNx * currentDims.baseWidth * clampedZoom;
    const panY =
      currentDims.viewportHeight / 2 - focusNy * currentDims.baseHeight * clampedZoom;

    setView(clampTransform({ zoom: clampedZoom, panX, panY }, currentDims));
  }, []);

  const stepZoom = (delta: number) => {
    const current = viewRef.current;
    const currentDims = dimsRef.current;
    if (currentDims.baseWidth <= 0) return;

    const nextZoom = clamp(current.zoom + delta, MIN_ZOOM, MAX_ZOOM);
    const centerNx =
      (currentDims.viewportWidth / 2 - current.panX) /
      (currentDims.baseWidth * current.zoom);
    const centerNy =
      (currentDims.viewportHeight / 2 - current.panY) /
      (currentDims.baseHeight * current.zoom);

    applyZoomCentered(nextZoom, centerNx, centerNy);
  };

  // --- Drawing Handlers (Mode === "draw") ---
  const extractPoint = (
    clientX: number,
    clientY: number,
    pointerType: string,
    pressureRaw: number,
    tiltX = 0,
    tiltY = 0,
  ): StrokePoint | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const nx = clamp((clientX - rect.left) / rect.width, 0, 1);
    const ny = clamp((clientY - rect.top) / rect.height, 0, 1);
    const isPen = pointerType === "pen";
    const pressure = isPen ? (pressureRaw > 0 ? pressureRaw : 0.55) : 0.5;
    const tilt = isPen ? Math.min(1, Math.hypot(tiltX, tiltY) / 60) : 0;

    return { nx, ny, pressure, tilt };
  };

  const handleCanvasPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (mode !== "draw") return;

    const now = performance.now();
    // Palm rejection: ignore accidental touch while S Pen is active
    if (
      event.pointerType === "touch" &&
      (activeDrawPointerTypeRef.current === "pen" ||
        now - lastPenEventAtRef.current < 450)
    ) {
      return;
    }

    if (event.pointerType === "pen") {
      lastPenEventAtRef.current = now;
      setIsPenActive(true);
    }

    if (activeDrawPointerIdRef.current !== null) return;

    const pt = extractPoint(
      event.clientX,
      event.clientY,
      event.pointerType,
      event.pressure,
      event.tiltX,
      event.tiltY,
    );
    if (!pt) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);

    activeDrawPointerIdRef.current = event.pointerId;
    activeDrawPointerTypeRef.current = event.pointerType;

    const newStroke: Stroke = [pt];
    activeStrokeRef.current = newStroke;
    strokesRef.current.push(newStroke);

    setExportNotice(null);
    if (!hasSignature) setHasSignature(true);
    redrawCanvas();
  };

  const handleCanvasPointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (mode !== "draw") return;
    if (event.pointerId !== activeDrawPointerIdRef.current) return;
    if (!activeStrokeRef.current) return;

    if (event.pointerType === "pen") {
      lastPenEventAtRef.current = performance.now();
    }

    event.preventDefault();

    const nativeEvents = event.nativeEvent.getCoalescedEvents?.() ?? [
      event.nativeEvent,
    ];

    for (const coalesced of nativeEvents) {
      const pt = extractPoint(
        coalesced.clientX,
        coalesced.clientY,
        coalesced.pointerType,
        coalesced.pressure,
        coalesced.tiltX,
        coalesced.tiltY,
      );
      if (pt) {
        activeStrokeRef.current.push(pt);
      }
    }

    redrawCanvas();
  };

  const finishDrawStroke = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (event.pointerId !== activeDrawPointerIdRef.current) return;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    activeDrawPointerIdRef.current = null;
    activeDrawPointerTypeRef.current = null;
    activeStrokeRef.current = null;
  };

  // --- Navigation Handlers (Mode === "navigate": 1-finger pan + 2-finger pinch-to-zoom) ---
  const handleViewportPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (mode !== "navigate") return;

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    navPointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    const pts = [...navPointersRef.current.values()];
    if (pts.length === 1) {
      panStartRef.current = {
        x: pts[0].x,
        y: pts[0].y,
        panX: viewRef.current.panX,
        panY: viewRef.current.panY,
      };
      pinchStartRef.current = null;
    } else if (pts.length === 2) {
      const rect = event.currentTarget.getBoundingClientRect();
      const distance = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2 - rect.left;
      const midY = (pts[0].y + pts[1].y) / 2 - rect.top;

      pinchStartRef.current = {
        distance: Math.max(10, distance),
        zoom: viewRef.current.zoom,
        midX,
        midY,
        panX: viewRef.current.panX,
        panY: viewRef.current.panY,
      };
      panStartRef.current = null;
    }
  };

  const handleViewportPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (mode !== "navigate") return;
    if (!navPointersRef.current.has(event.pointerId)) return;

    event.preventDefault();
    navPointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    const pts = [...navPointersRef.current.values()];
    const currentDims = dimsRef.current;

    if (pts.length === 2 && pinchStartRef.current) {
      const start = pinchStartRef.current;
      const rect = event.currentTarget.getBoundingClientRect();
      const currDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const currMidX = (pts[0].x + pts[1].x) / 2 - rect.left;
      const currMidY = (pts[0].y + pts[1].y) / 2 - rect.top;

      const nextZoom = clamp(
        start.zoom * (currDist / start.distance),
        MIN_ZOOM,
        MAX_ZOOM,
      );
      const ratio = nextZoom / start.zoom;

      const nextPanX = currMidX - (start.midX - start.panX) * ratio;
      const nextPanY = currMidY - (start.midY - start.panY) * ratio;

      setView(clampTransform({ zoom: nextZoom, panX: nextPanX, panY: nextPanY }, currentDims));
    } else if (pts.length === 1 && panStartRef.current) {
      const start = panStartRef.current;
      const dx = pts[0].x - start.x;
      const dy = pts[0].y - start.y;

      setView(
        clampTransform(
          {
            zoom: viewRef.current.zoom,
            panX: start.panX + dx,
            panY: start.panY + dy,
          },
          currentDims,
        ),
      );
    }
  };

  const handleViewportPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (mode !== "navigate") return;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    navPointersRef.current.delete(event.pointerId);
    const pts = [...navPointersRef.current.values()];

    if (pts.length === 1) {
      panStartRef.current = {
        x: pts[0].x,
        y: pts[0].y,
        panX: viewRef.current.panX,
        panY: viewRef.current.panY,
      };
      pinchStartRef.current = null;
    } else {
      panStartRef.current = null;
      pinchStartRef.current = null;
    }
  };

  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    if (mode !== "navigate") return;
    event.preventDefault();

    const currentDims = dimsRef.current;
    const current = viewRef.current;
    if (currentDims.baseWidth <= 0) return;

    const rect = event.currentTarget.getBoundingClientRect();
    const cursorX = event.clientX - rect.left;
    const cursorY = event.clientY - rect.top;

    const nextZoom = clamp(
      current.zoom * (event.deltaY < 0 ? 1.12 : 0.89),
      MIN_ZOOM,
      MAX_ZOOM,
    );
    const ratio = nextZoom / current.zoom;
    const nextPanX = cursorX - (cursorX - current.panX) * ratio;
    const nextPanY = cursorY - (cursorY - current.panY) * ratio;

    setView(clampTransform({ zoom: nextZoom, panX: nextPanX, panY: nextPanY }, currentDims));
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

  const zoomPercent = Math.round(view.zoom * 100);
  const iframeScale = dims.baseWidth > 0 ? dims.baseWidth / CERT_WIDTH_PX : 1;

  const controlsBar = (
    <div className="flex flex-col gap-2.5 rounded-xl border border-white/[0.08] bg-[#17131d]/85 px-3.5 py-2.5 backdrop-blur-md">
      {/* Row 1: Primary Mode Switch + Fullscreen + Clear + Save */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Modo de interação com o certificado"
          className="inline-flex rounded-full border border-white/10 bg-[#0A0A0D]/75 p-0.5"
        >
          <button
            type="button"
            onClick={() => setMode("draw")}
            aria-pressed={mode === "draw"}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[0.62rem] uppercase tracking-[0.12em] transition-colors cursor-pointer ${
              mode === "draw"
                ? "bg-amber-500/20 text-[#E5CC9D]"
                : "text-[#b9b1bb] hover:text-[#f4f0eb]"
            }`}
          >
            <PenTool size={12} strokeWidth={1.6} aria-hidden="true" />
            <span>{isPenActive ? "S Pen / Assinar" : "Assinar"}</span>
          </button>

          <button
            type="button"
            onClick={() => setMode("navigate")}
            aria-pressed={mode === "navigate"}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[0.62rem] uppercase tracking-[0.12em] transition-colors cursor-pointer ${
              mode === "navigate"
                ? "bg-amber-500/20 text-[#E5CC9D]"
                : "text-[#b9b1bb] hover:text-[#f4f0eb]"
            }`}
          >
            <Move size={12} strokeWidth={1.6} aria-hidden="true" />
            <span>Zoom / Mover</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <motion.button
            type="button"
            onClick={() => setIsFullscreen((prev) => !prev)}
            whileTap={reduceMotion ? undefined : { scale: 0.96 }}
            transition={{ type: "spring", duration: 0.3, bounce: 0 }}
            aria-pressed={isFullscreen}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[0.6rem] uppercase tracking-[0.12em] text-[#f4f0eb] transition-colors hover:border-amber-500/35 hover:text-[#E5CC9D] cursor-pointer"
          >
            {isFullscreen ? (
              <>
                <Minimize2 size={12} strokeWidth={1.6} aria-hidden="true" />
                <span>Sair</span>
              </>
            ) : (
              <>
                <Maximize2 size={12} strokeWidth={1.6} aria-hidden="true" />
                <span>Apenas certificado</span>
              </>
            )}
          </motion.button>

          <motion.button
            type="button"
            onClick={handleClear}
            disabled={!hasSignature}
            whileTap={reduceMotion || !hasSignature ? undefined : { scale: 0.96 }}
            transition={{ type: "spring", duration: 0.3, bounce: 0 }}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[0.6rem] uppercase tracking-[0.12em] text-[#b9b1bb] transition-colors hover:border-amber-500/35 hover:text-[#f4f0eb] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <Eraser size={12} strokeWidth={1.5} aria-hidden="true" />
            <span>Limpar</span>
          </motion.button>

          <motion.button
            type="button"
            onClick={handleDownload}
            disabled={!rawHtml}
            whileTap={reduceMotion ? undefined : { scale: 0.96 }}
            transition={{ type: "spring", duration: 0.3, bounce: 0 }}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-amber-500/45 bg-amber-500/15 px-3 py-1 font-mono text-[0.6rem] uppercase tracking-[0.12em] text-[#E5CC9D] transition-colors hover:bg-amber-500/25 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <Download size={12} strokeWidth={1.6} aria-hidden="true" />
            <span>Salvar</span>
          </motion.button>
        </div>
      </div>

      {/* Row 2: Quick Zoom Controls & Signature/Rubrica Focus Shortcuts */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[0.58rem] uppercase tracking-[0.14em] text-[#b9b1bb]/75 mr-1">
            Foco:
          </span>
          <button
            type="button"
            onClick={() => applyZoomCentered(2.15, 0.3, 0.82)}
            className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[0.6rem] uppercase tracking-[0.1em] text-[#E5CC9D] transition-colors hover:border-amber-500/40 hover:bg-amber-500/10 cursor-pointer"
          >
            Vitória + Rubrica
          </button>
          <button
            type="button"
            onClick={() => applyZoomCentered(2.15, 0.7, 0.82)}
            className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[0.6rem] uppercase tracking-[0.1em] text-[#E5CC9D] transition-colors hover:border-amber-500/40 hover:bg-amber-500/10 cursor-pointer"
          >
            Gabriel + Rubrica
          </button>
          <button
            type="button"
            onClick={() => applyZoomCentered(1, 0.5, 0.5)}
            className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[0.6rem] uppercase tracking-[0.1em] text-[#b9b1bb] transition-colors hover:border-white/25 hover:text-[#f4f0eb] cursor-pointer"
          >
            100%
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => stepZoom(-0.35)}
            disabled={view.zoom <= MIN_ZOOM + 0.01}
            aria-label="Diminuir zoom"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-[#b9b1bb] hover:text-[#f4f0eb] disabled:opacity-35 cursor-pointer"
          >
            <ZoomOut size={12} />
          </button>
          <span className="min-w-[3.2rem] text-center font-mono text-[0.62rem] text-[#E5CC9D] tabular-nums">
            {zoomPercent}%
          </span>
          <button
            type="button"
            onClick={() => stepZoom(0.35)}
            disabled={view.zoom >= MAX_ZOOM - 0.01}
            aria-label="Aumentar zoom"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-[#b9b1bb] hover:text-[#f4f0eb] disabled:opacity-35 cursor-pointer"
          >
            <ZoomIn size={12} />
          </button>
        </div>
      </div>
    </div>
  );

  const stageElement = (
    <div
      ref={viewportRef}
      onPointerDown={handleViewportPointerDown}
      onPointerMove={handleViewportPointerMove}
      onPointerUp={handleViewportPointerUp}
      onPointerCancel={handleViewportPointerUp}
      onWheel={handleWheel}
      className={`relative w-full overflow-hidden rounded-2xl border border-amber-500/25 bg-[#0A0A0B] shadow-[0_24px_70px_-16px_rgba(0,0,0,0.75)] select-none ${
        isFullscreen ? "flex-1 min-h-0" : "aspect-[297/210]"
      } ${mode === "navigate" ? "cursor-grab active:cursor-grabbing" : ""}`}
      style={{
        touchAction: "none",
        overscrollBehavior: "none",
      }}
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
      ) : (
        <div
          className="relative"
          style={{
            width: dims.baseWidth > 0 ? `${dims.baseWidth}px` : "100%",
            height: dims.baseHeight > 0 ? `${dims.baseHeight}px` : "100%",
            transform: `translate3d(${view.panX}px, ${view.panY}px, 0) scale(${view.zoom})`,
            transformOrigin: "0 0",
            willChange: "transform",
          }}
        >
          {iframeSrcDoc ? (
            <iframe
              title="Certificado de Compromisso"
              srcDoc={iframeSrcDoc}
              className="pointer-events-none block border-0"
              style={{
                width: `${CERT_WIDTH_PX}px`,
                height: `${CERT_HEIGHT_PX}px`,
                transform: `scale(${iframeScale})`,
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

          {/* Transparent HiDPI Signature Layer locked 1:1 with the scaled certificate */}
          <canvas
            ref={canvasRef}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={finishDrawStroke}
            onPointerCancel={finishDrawStroke}
            aria-label="Área de assinatura com S Pen ou toque sobre o certificado"
            className={`absolute inset-0 z-10 block h-full w-full ${
              mode === "draw"
                ? "pointer-events-auto cursor-crosshair"
                : "pointer-events-none"
            }`}
            style={{
              touchAction: "none",
              overscrollBehavior: "none",
            }}
          />
        </div>
      )}
    </div>
  );

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.12, ease: EASE_OUT }}
      className={
        isFullscreen
          ? "fixed inset-0 z-50 flex flex-col gap-3 bg-[#0A0A0D] p-2.5 sm:p-5"
          : "mt-8 w-full max-w-5xl mx-auto flex flex-col gap-3.5"
      }
      style={
        isFullscreen
          ? { touchAction: "none", overscrollBehavior: "none" }
          : undefined
      }
    >
      {controlsBar}
      {stageElement}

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
