"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Heart, Lock, X } from "lucide-react";
import { LiveCounter } from "@/components/live-counter";
import { GoldParticles } from "@/components/gold-particles";
import { AudioPlayer } from "@/components/audio-player";
import { SITE_CONFIG } from "@/config/proposal";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const PROPOSAL_STORAGE_KEY = "proposal-acceptance:v1";
const TAP_WINDOW_MS = 3_000;
const REQUIRED_SECRET_TAPS = 7;

type ProposalStatus = {
  accepted: boolean;
  acceptedAt: string | null;
};

type ButtonMotionState = { x: number; y: number; rotate: number };
type Spark = { id: number; x: number; y: number };

const SERVER_STATUS: ProposalStatus = { accepted: false, acceptedAt: null };
let cachedRaw: string | null | undefined;
let cachedSnapshot: ProposalStatus = SERVER_STATUS;
const listeners = new Set<() => void>();

function readProposalSnapshot(): ProposalStatus {
  if (typeof window === "undefined") return SERVER_STATUS;

  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(PROPOSAL_STORAGE_KEY);
  } catch {
    return SERVER_STATUS;
  }

  if (raw === cachedRaw) {
    return cachedSnapshot;
  }

  cachedRaw = raw;
  if (!raw) {
    cachedSnapshot = SERVER_STATUS;
    return cachedSnapshot;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<ProposalStatus>;
    cachedSnapshot = {
      accepted: Boolean(parsed.accepted),
      acceptedAt: typeof parsed.acceptedAt === "string" ? parsed.acceptedAt : null,
    };
  } catch {
    cachedSnapshot = SERVER_STATUS;
  }

  return cachedSnapshot;
}

function getServerProposalSnapshot(): ProposalStatus {
  return SERVER_STATUS;
}

function subscribeProposalStatus(callback: () => void): () => void {
  listeners.add(callback);
  const onStorage = (event: StorageEvent) => {
    if (event.key === PROPOSAL_STORAGE_KEY || event.key === null) {
      callback();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function writeCachedProposalStatus(status: ProposalStatus): void {
  if (typeof window === "undefined") return;
  try {
    if (!status.accepted) {
      window.localStorage.removeItem(PROPOSAL_STORAGE_KEY);
    } else {
      window.localStorage.setItem(PROPOSAL_STORAGE_KEY, JSON.stringify(status));
    }
  } catch {
    // Ignore storage quota or private-mode errors
  }
  cachedRaw = undefined;
  listeners.forEach((listener) => listener());
}

function formatConfirmedDateTime(iso: string): {
  timestamp: Date;
  fullLabel: string;
  timeLabel: string;
} | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;

  const dateLabel = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  }).format(date);

  const timeLabel = new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
    timeZone: "America/Sao_Paulo",
  }).format(date);

  return {
    timestamp: date,
    fullLabel: `${dateLabel} às ${timeLabel}`,
    timeLabel,
  };
}

export function ProposalFinale() {
  const reduceMotion = useReducedMotion();
  const { proposal } = SITE_CONFIG.sections;

  const proposalStatus = useSyncExternalStore(
    subscribeProposalStatus,
    readProposalSnapshot,
    getServerProposalSnapshot,
  );

  const noZoneRef = useRef<HTMLDivElement>(null);
  const noButtonRef = useRef<HTMLButtonElement>(null);
  const tapTimestampsRef = useRef<number[]>([]);

  const [motionState, setMotionState] = useState<ButtonMotionState>({
    x: 0,
    y: 0,
    rotate: 0,
  });
  const [sparks, setSparks] = useState<Spark[]>([]);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isSyncingStatus, setIsSyncingStatus] = useState(true);

  // Secret creator reset modal state
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetSecretInput, setResetSecretInput] = useState("");
  const [resetError, setResetError] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  // Sync with server API on mount & handle secret ?reset=CHAVE URL shortcut
  useEffect(() => {
    const controller = new AbortController();

    const syncWithServer = async () => {
      const params = new URLSearchParams(window.location.search);
      const urlResetSecret = params.get("reset");

      if (urlResetSecret) {
        // Remove query string immediately so no trace stays in the URL
        const cleanUrl = `${window.location.pathname}${window.location.hash}`;
        window.history.replaceState(null, "", cleanUrl);

        try {
          const deleteRes = await fetch("/api/proposal", {
            method: "DELETE",
            headers: { "x-reset-secret": urlResetSecret },
            signal: controller.signal,
          });
          if (deleteRes.ok) {
            writeCachedProposalStatus(SERVER_STATUS);
            return;
          }
        } catch {
          // Fall through to GET sync if network/abort occurs
        }
      }

      try {
        const res = await fetch("/api/proposal", {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) return;
        const remote = (await res.json()) as ProposalStatus;
        writeCachedProposalStatus({
          accepted: Boolean(remote.accepted),
          acceptedAt: typeof remote.acceptedAt === "string" ? remote.acceptedAt : null,
        });
      } catch {
        // Keep localStorage cache silently if offline
      } finally {
        if (!controller.signal.aborted) {
          setIsSyncingStatus(false);
        }
      }
    };

    void syncWithServer();
    return () => controller.abort();
  }, []);

  const acceptedInfo =
    proposalStatus.accepted && proposalStatus.acceptedAt
      ? formatConfirmedDateTime(proposalStatus.acceptedAt)
      : null;

  const dodge = (pointerX?: number, pointerY?: number) => {
    if (!noZoneRef.current || !noButtonRef.current || proposalStatus.accepted) return;
    const zone = noZoneRef.current.getBoundingClientRect();
    const button = noButtonRef.current.getBoundingClientRect();

    const maxX = Math.max(50, (zone.width - button.width) / 2 - 20);
    const maxY = Math.max(35, (zone.height - button.height) / 2 - 20);

    let targetX = 0;
    let targetY = 0;
    let targetRotate = 0;

    if (pointerX !== undefined && pointerY !== undefined) {
      let dx = motionState.x - pointerX;
      let dy = motionState.y - pointerY;
      const len = Math.hypot(dx, dy);

      if (len < 1) {
        dx = (Math.random() - 0.5) * 2;
        dy = (Math.random() - 0.5) * 2;
      } else {
        dx /= len;
        dy /= len;
      }

      const angleOffset = (Math.random() - 0.5) * 0.9;
      const cosA = Math.cos(angleOffset);
      const sinA = Math.sin(angleOffset);
      const deflectX = dx * cosA - dy * sinA;
      const deflectY = dx * sinA + dy * cosA;

      const jumpDist = 170 + Math.random() * 110;
      targetX = motionState.x + deflectX * jumpDist;
      targetY = motionState.y + deflectY * jumpDist;

      if (targetX > maxX) {
        targetX = -maxX + Math.random() * (maxX * 0.7);
      } else if (targetX < -maxX) {
        targetX = maxX - Math.random() * (maxX * 0.7);
      }

      if (targetY > maxY) {
        targetY = -maxY + Math.random() * (maxY * 0.7);
      } else if (targetY < -maxY) {
        targetY = maxY - Math.random() * (maxY * 0.7);
      }

      targetRotate = targetX - motionState.x > 0 ? 12 : -12;
    } else {
      targetX = (Math.random() > 0.5 ? 1 : -1) * (maxX * (0.6 + Math.random() * 0.35));
      targetY = (Math.random() > 0.5 ? 1 : -1) * (maxY * (0.6 + Math.random() * 0.35));
      targetRotate = (Math.random() - 0.5) * 22;
    }

    const sparkId = Date.now() + Math.random();
    setSparks((prev) => [...prev.slice(-3), { id: sparkId, x: motionState.x, y: motionState.y }]);

    setMotionState({
      x: targetX,
      y: targetY,
      rotate: targetRotate,
    });
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!noZoneRef.current || !noButtonRef.current || proposalStatus.accepted) return;
    const zone = noZoneRef.current.getBoundingClientRect();
    const zoneCenterX = zone.left + zone.width / 2;
    const zoneCenterY = zone.top + zone.height / 2;

    const pointerX = event.clientX - zoneCenterX;
    const pointerY = event.clientY - zoneCenterY;

    if (Math.hypot(pointerX - motionState.x, pointerY - motionState.y) < 130) {
      dodge(pointerX, pointerY);
    }
  };

  const confirm = async () => {
    if (isConfirming || proposalStatus.accepted) return;
    setIsConfirming(true);

    // Optimistic local save for immediate response
    const optimisticIso = new Date().toISOString();
    writeCachedProposalStatus({ accepted: true, acceptedAt: optimisticIso });

    try {
      const res = await fetch("/api/proposal", { method: "POST" });
      if (res.ok) {
        const saved = (await res.json()) as ProposalStatus;
        if (saved.accepted && saved.acceptedAt) {
          writeCachedProposalStatus(saved);
        }
      }
    } catch {
      // Optimistic cache stays preserved if request fails offline
    } finally {
      setIsConfirming(false);
    }
  };

  const handleSecretTap = () => {
    const now = Date.now();
    const recent = tapTimestampsRef.current.filter(
      (ts) => now - ts <= TAP_WINDOW_MS,
    );
    recent.push(now);
    tapTimestampsRef.current = recent;

    if (recent.length >= REQUIRED_SECRET_TAPS) {
      tapTimestampsRef.current = [];
      setResetError(null);
      setResetSecretInput("");
      setShowResetModal(true);
    }
  };

  const handleSecretResetSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!resetSecretInput.trim() || isResetting) return;

    setIsResetting(true);
    setResetError(null);

    try {
      const res = await fetch("/api/proposal", {
        method: "DELETE",
        headers: {
          "x-reset-secret": resetSecretInput.trim(),
        },
      });

      if (res.status === 401) {
        setResetError("Chave inválida.");
        return;
      }

      if (!res.ok) {
        setResetError("Não foi possível resetar agora.");
        return;
      }

      writeCachedProposalStatus(SERVER_STATUS);
      setShowResetModal(false);
      setResetSecretInput("");
    } catch {
      setResetError("Erro de conexão ao tentar resetar.");
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <section id="alianca" className="experience-section proposal-section" aria-labelledby="proposal-heading">
      <div className="section-inner proposal-inner">
        <AudioPlayer music={proposal.music} compact delay={0.08} className="proposal-music" />

        <LiveCounter />

        <div className="proposal-divider" aria-hidden="true"><span /></div>
        <AnimatePresence mode="wait" initial={false}>
          {!acceptedInfo && isSyncingStatus ? (
            <motion.div
              key="syncing"
              className="flex min-h-[240px] flex-col items-center justify-center gap-3 text-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              aria-live="polite"
            >
              <span
                aria-hidden="true"
                className="h-8 w-8 rounded-full border border-[#BCA6FF]/30 border-t-[#9671F6] animate-spin"
              />
              <span className="font-mono text-[0.65rem] uppercase tracking-[0.16em] text-[#DDD0FF]">
                Sincronizando registro...
              </span>
            </motion.div>
          ) : acceptedInfo ? (
            <motion.article
              key="accepted"
              className="confirmation-card"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.4, ease: EASE_OUT }}
              aria-live="polite"
              aria-labelledby="confirmation-title"
            >
              <GoldParticles active />
              <span className="confirmation-mark" aria-hidden="true"><Heart size={18} strokeWidth={1.4} /></span>
              <p className="eyebrow">{SITE_CONFIG.coupleNames} • UM NOVO CAPÍTULO COMEÇA</p>
              <h2 id="confirmation-title" className="display-title confirmation-title">Compromisso Iniciado</h2>
              <p className="confirmation-message">Um sim guardado com carinho, neste instante.</p>
              <time className="confirmation-time" dateTime={acceptedInfo.timestamp.toISOString()}>
                {acceptedInfo.timeLabel}
              </time>
              <p
                onClick={handleSecretTap}
                className="confirmation-date cursor-default select-none"
              >
                {acceptedInfo.fullLabel}
              </p>
            </motion.article>
          ) : (
            <motion.div
              key="question"
              className="proposal-question"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: EASE_OUT }}
            >
              <p className="eyebrow">{proposal.chapter}</p>
              <h2 id="proposal-heading" className="display-title proposal-title">{proposal.question}</h2>
              <p className="body-copy proposal-description">{proposal.description}</p>
              <button
                className="accept-button"
                type="button"
                onClick={confirm}
                disabled={isConfirming}
              >
                {isConfirming ? "Registrando..." : proposal.acceptLabel}{" "}
                <Heart size={16} strokeWidth={1.5} aria-hidden="true" />
              </button>
              <div className="no-zone" ref={noZoneRef} onPointerMove={handlePointerMove}>
                <AnimatePresence>
                  {sparks.map((spark) => (
                    <motion.span
                      key={spark.id}
                      className="dodge-spark"
                      initial={{ opacity: 0.8, scale: 0.6 }}
                      animate={{ opacity: 0, scale: 1.8, y: -12 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.45, ease: EASE_OUT }}
                      style={{
                        left: `calc(50% + ${spark.x}px)`,
                        top: `calc(50% + ${spark.y}px)`,
                      }}
                    />
                  ))}
                </AnimatePresence>
                <motion.button
                  ref={noButtonRef}
                  className="decline-button"
                  type="button"
                  animate={
                    reduceMotion
                      ? { x: motionState.x, y: motionState.y }
                      : {
                          x: motionState.x,
                          y: motionState.y,
                          rotate: motionState.rotate,
                          scale: [1, 0.93, 1.07, 1],
                        }
                  }
                  transition={
                    reduceMotion
                      ? { duration: 0.1 }
                      : {
                          type: "spring",
                          stiffness: 440,
                          damping: 23,
                          mass: 0.55,
                        }
                  }
                  onMouseEnter={(e) => {
                    const zone = noZoneRef.current?.getBoundingClientRect();
                    if (zone) {
                      const zoneCenterX = zone.left + zone.width / 2;
                      const zoneCenterY = zone.top + zone.height / 2;
                      dodge(e.clientX - zoneCenterX, e.clientY - zoneCenterY);
                    } else {
                      dodge();
                    }
                  }}
                  onTouchStart={(e) => {
                    e.preventDefault();
                    dodge();
                  }}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    dodge();
                  }}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    dodge();
                  }}
                >
                  Não
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <span
        onClick={handleSecretTap}
        className="section-index cursor-default select-none"
        aria-hidden="true"
      >
        05 <span /> 05
      </span>

      {/* Minimalist secret reset modal for the creator */}
      <AnimatePresence>
        {showResetModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-labelledby="secret-reset-title"
          >
            <motion.form
              onSubmit={handleSecretResetSubmit}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className="w-full max-w-sm rounded-2xl border border-[#BCA6FF]/20 bg-[#120d1d] p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-mono text-[0.65rem] uppercase tracking-[0.15em] text-[#BCA6FF]">
                  <Lock size={13} strokeWidth={1.6} aria-hidden="true" />
                  <span id="secret-reset-title">Reset Administrativo</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowResetModal(false)}
                  aria-label="Fechar"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#DDD0FF] hover:bg-[#4B2E83]/30 hover:text-[#F5F2FF] cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>

              <input
                type="password"
                autoFocus
                value={resetSecretInput}
                onChange={(e) => setResetSecretInput(e.target.value)}
                placeholder="Digite a chave secreta"
                className="mt-4 w-full rounded-xl border border-[#BCA6FF]/20 bg-[#08060f] px-3.5 py-2.5 text-sm text-[#F5F2FF] placeholder:text-[#DDD0FF]/45 focus:border-[#9671F6] focus:outline-none"
              />

              {resetError && (
                <p className="mt-2 text-xs text-rose-400" role="alert">
                  {resetError}
                </p>
              )}

              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowResetModal(false)}
                  className="min-h-[38px] rounded-full border border-[#BCA6FF]/20 px-4 py-1.5 text-xs text-[#DDD0FF] transition-colors hover:text-[#F5F2FF] active:scale-[0.97] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isResetting || !resetSecretInput.trim()}
                  className="min-h-[38px] rounded-full border border-[#9671F6]/50 bg-[#6C44D9]/30 px-4 py-1.5 text-xs font-medium text-[#F5F2FF] transition-colors hover:bg-[#6C44D9]/45 active:scale-[0.97] disabled:opacity-45 cursor-pointer"
                >
                  {isResetting ? "Resetando..." : "Confirmar Reset"}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
