"use client";

import {
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { Award, Download, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { SITE_CONFIG } from "@/config/proposal";

/**
 * Caminho da imagem escaneada do certificado físico assinado.
 * Salve o arquivo em: public/certificado-assinado.jpg
 * (Caso use .png ou .webp, basta ajustar a extensão abaixo.)
 */
export const SCANNED_CERTIFICATE_SRC = "/certificado-assinado.jpg";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const MIN_ZOOM = 1;
const MAX_ZOOM = 2.4;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function AllianceCertificate() {
  const reduceMotion = useReducedMotion();

  const [imageStatus, setImageStatus] = useState<"loading" | "loaded" | "missing">(
    "loading",
  );
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  const stageRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{
    x: number;
    y: number;
    panX: number;
    panY: number;
  } | null>(null);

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

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (zoom <= 1 || imageStatus !== "loaded") return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStartRef.current = {
      x: event.clientX,
      y: event.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current || zoom <= 1) return;
    const dx = event.clientX - dragStartRef.current.x;
    const dy = event.clientY - dragStartRef.current.y;
    setPan(
      clampPan(
        dragStartRef.current.panX + dx,
        dragStartRef.current.panY + dy,
        zoom,
      ),
    );
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragStartRef.current = null;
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
              className="display-title mt-4 text-[clamp(2.35rem,5.2vw,4rem)] leading-[1.03] tracking-[-0.03em] text-balance"
            >
              Certificado de Compromisso
            </h1>
            <p className="body-copy mx-auto mt-3 max-w-lg text-center">
              Registro permanente das nossas assinaturas e da nossa aliança diante
              de Deus.
            </p>
          </header>

          {/* Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#17131d]/80 px-4 py-2.5 backdrop-blur-md">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => applyZoom(zoom - 0.35)}
                disabled={imageStatus !== "loaded" || zoom <= MIN_ZOOM}
                aria-label="Diminuir zoom"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-[#b9b1bb] transition-colors hover:text-[#f4f0eb] disabled:opacity-35 cursor-pointer"
              >
                <ZoomOut size={14} />
              </button>
              <span className="min-w-[3.4rem] text-center font-mono text-[0.65rem] text-[#E5CC9D] tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => applyZoom(zoom + 0.35)}
                disabled={imageStatus !== "loaded" || zoom >= MAX_ZOOM}
                aria-label="Ampliar zoom"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-[#b9b1bb] transition-colors hover:text-[#f4f0eb] disabled:opacity-35 cursor-pointer"
              >
                <ZoomIn size={14} />
              </button>

              {zoom > 1 && (
                <button
                  type="button"
                  onClick={resetView}
                  className="ml-1 inline-flex h-8 items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 font-mono text-[0.6rem] uppercase tracking-[0.1em] text-[#b9b1bb] hover:text-[#f4f0eb] cursor-pointer"
                >
                  <RotateCcw size={11} />
                  <span>Resetar</span>
                </button>
              )}
            </div>

            {imageStatus === "loaded" ? (
              <a
                href={SCANNED_CERTIFICATE_SRC}
                download="certificado-compromisso-assinado.jpg"
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-amber-500/45 bg-amber-500/15 px-3.5 py-1.5 font-mono text-[0.62rem] uppercase tracking-[0.12em] text-[#E5CC9D] transition-colors hover:bg-amber-500/25"
              >
                <Download size={13} strokeWidth={1.6} aria-hidden="true" />
                <span>Baixar Certificado</span>
              </a>
            ) : (
              <span className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 font-mono text-[0.62rem] uppercase tracking-[0.12em] text-[#b9b1bb]/60">
                <Download size={13} strokeWidth={1.6} aria-hidden="true" />
                <span>Baixar Certificado</span>
              </span>
            )}
          </div>

          {/* Scanned Certificate Frame */}
          <div
            ref={stageRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`relative w-full aspect-[297/210] overflow-hidden rounded-2xl border border-amber-500/25 bg-[#0A0A0B] shadow-[0_24px_70px_-16px_rgba(0,0,0,0.75)] select-none ${
              zoom > 1 && imageStatus === "loaded"
                ? "cursor-grab active:cursor-grabbing touch-none"
                : ""
            }`}
            style={zoom > 1 ? { touchAction: "none" } : undefined}
          >
            {imageStatus !== "missing" && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={SCANNED_CERTIFICATE_SRC}
                alt={`Certificado de Compromisso assinado — ${SITE_CONFIG.coupleNames}`}
                draggable={false}
                onLoad={() => setImageStatus("loaded")}
                onError={() => setImageStatus("missing")}
                className={`h-full w-full object-contain transition-opacity duration-300 ${
                  imageStatus === "loaded" ? "opacity-100" : "opacity-0"
                }`}
                style={{
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                  transformOrigin: "center center",
                  willChange: "transform",
                }}
              />
            )}

            {imageStatus === "loading" && (
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="font-mono text-xs uppercase tracking-[0.16em] text-[#b9b1bb]">
                  Carregando certificado...
                </span>
              </div>
            )}

            {imageStatus === "missing" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
                <span
                  className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-amber-500/25 bg-amber-500/[0.06] text-[#E5CC9D]"
                  aria-hidden="true"
                >
                  <Award size={20} strokeWidth={1.3} />
                </span>
                <p className="font-serif text-2xl text-[#f4f0eb]">
                  Certificado físico em preparação
                </p>
                <p className="max-w-md text-xs leading-relaxed text-[#b9b1bb]">
                  Assim que o certificado assinado for digitalizado e salvo em{" "}
                  <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[0.68rem] text-[#E5CC9D]">
                    public{SCANNED_CERTIFICATE_SRC}
                  </code>
                  , ele aparecerá aqui em alta resolução.
                </p>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
