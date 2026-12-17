"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  Feather,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SITE_CONFIG } from "@/config/proposal";
import { POEMS, type Poem } from "@/data/poems";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const FAVORITES_STORAGE_KEY = "poems-favorites:v1";

const EMPTY_FAVORITES: readonly string[] = [];
let cachedFavRaw: string | null | undefined;
let cachedFavList: readonly string[] = EMPTY_FAVORITES;
const favoriteListeners = new Set<() => void>();

function readFavoritePoemsSnapshot(): readonly string[] {
  if (typeof window === "undefined") return EMPTY_FAVORITES;

  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
  } catch {
    return EMPTY_FAVORITES;
  }

  if (raw === cachedFavRaw) {
    return cachedFavList;
  }

  cachedFavRaw = raw;
  if (!raw) {
    cachedFavList = EMPTY_FAVORITES;
    return cachedFavList;
  }

  try {
    const parsed = JSON.parse(raw);
    cachedFavList = Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : EMPTY_FAVORITES;
  } catch {
    cachedFavList = EMPTY_FAVORITES;
  }

  return cachedFavList;
}

function getServerFavoriteSnapshot(): readonly string[] {
  return EMPTY_FAVORITES;
}

function subscribeFavoritePoems(callback: () => void): () => void {
  favoriteListeners.add(callback);
  const onStorage = (event: StorageEvent) => {
    if (event.key === FAVORITES_STORAGE_KEY || event.key === null) {
      cachedFavRaw = undefined;
      callback();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    favoriteListeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function toggleFavoritePoem(poemId: string): void {
  if (typeof window === "undefined") return;
  const current = readFavoritePoemsSnapshot();
  const next = current.includes(poemId)
    ? current.filter((id) => id !== poemId)
    : [...current, poemId];

  try {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }

  cachedFavRaw = undefined;
  favoriteListeners.forEach((listener) => listener());
}

export function PoemsSection() {
  const reduceMotion = useReducedMotion();
  const favorites = useSyncExternalStore(
    subscribeFavoritePoems,
    readFavoritePoemsSnapshot,
    getServerFavoriteSnapshot,
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const totalPoems = POEMS.length;
  const currentPoem: Poem | undefined = POEMS[activeIndex] ?? POEMS[0];

  const handleCopyPoem = async (poem: Poem) => {
    const shareText = `${poem.title}\n\n${poem.verses}\n\n— ${SITE_CONFIG.coupleNames}`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedId(poem.id);
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedId(null);
      }, 2_200);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  if (!currentPoem) {
    return null;
  }

  const isFavorited = favorites.includes(currentPoem.id);
  const isCopied = copiedId === currentPoem.id;
  const progressFraction = totalPoems > 0 ? (activeIndex + 1) / totalPoems : 1;

  return (
    <section
      id="poemas"
      className="experience-section devocional-book-section min-h-[100dvh] scroll-mt-0"
      aria-labelledby="poems-heading"
    >
      <div className="grain-overlay" aria-hidden="true" />

      <div className="section-inner relative z-10 flex flex-col items-center">
        <motion.div
          className="w-full max-w-2xl flex flex-col gap-6"
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE_OUT }}
        >
          {/* Editorial Header */}
          <header className="text-center">
            <p className="eyebrow uppercase tracking-[0.22em]">
              {SITE_CONFIG.coupleNames} • Coletânea Íntima
            </p>
            <h1
              id="poems-heading"
              className="display-title mt-4 text-[clamp(2.35rem,5.8vw,4.35rem)] leading-[1.02] tracking-[-0.03em] text-balance"
            >
              Poemas guardados para nós
            </h1>
            <p className="body-copy mx-auto mt-3 max-w-lg text-center">
              Versos escritos sem pressa para lembrar o que nasceu nos detalhes.
            </p>
          </header>

          {/* Poem Selector Tabs & Reading Progress */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-3 px-1">
              <span className="font-mono text-[0.62rem] uppercase tracking-[0.16em] text-[#BCA6FF] tabular-nums">
                Leitura {String(activeIndex + 1).padStart(2, "0")} /{" "}
                {String(totalPoems).padStart(2, "0")}
              </span>
              {favorites.length > 0 && (
                <span className="font-mono text-[0.6rem] uppercase tracking-[0.14em] text-[#DDD0FF] tabular-nums">
                  {favorites.length} favorita{favorites.length > 1 ? "s" : ""}
                </span>
              )}
            </div>

            <div
              className="h-[2px] w-full overflow-hidden rounded-full bg-[#BCA6FF]/15"
              aria-hidden="true"
            >
              <motion.div
                className="h-full origin-left bg-[#6C44D9]"
                initial={false}
                animate={{ scaleX: progressFraction }}
                transition={{ duration: 0.35, ease: EASE_OUT }}
              />
            </div>

            <nav
              aria-label="Índice de poemas"
              className="flex flex-wrap items-center justify-center gap-2 pt-1"
            >
              {POEMS.map((poem, index) => {
                const isActive = index === activeIndex;
                const isPoemFav = favorites.includes(poem.id);
                return (
                  <motion.button
                    key={poem.id}
                    type="button"
                    onClick={() => setActiveIndex(index)}
                    whileTap={reduceMotion ? undefined : { scale: 0.96 }}
                    transition={{ type: "spring", duration: 0.28, bounce: 0 }}
                    aria-current={isActive ? "true" : undefined}
                    className={`relative inline-flex min-h-[40px] items-center gap-2 rounded-full border px-4 py-1.5 font-mono text-[0.62rem] uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                      isActive
                        ? "border-[#9671F6]/60 text-[#F5F2FF]"
                        : "border-[#BCA6FF]/15 bg-[#120d1d]/75 text-[#DDD0FF] hover:border-[#9671F6]/45 hover:text-[#F5F2FF]"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="poem-selector-pill"
                        transition={{ type: "spring", duration: 0.34, bounce: 0 }}
                        className="absolute inset-0 rounded-full bg-[#6C44D9]/32 shadow-[inset_0_1px_0_rgba(245,242,255,0.14)]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{String(index + 1).padStart(2, "0")}</span>
                    <span className="relative z-10 max-w-[140px] truncate">{poem.title}</span>
                    {isPoemFav && (
                      <BookmarkCheck
                        size={11}
                        strokeWidth={1.6}
                        aria-hidden="true"
                        className="relative z-10 shrink-0 text-[#BCA6FF]"
                      />
                    )}
                  </motion.button>
                );
              })}
            </nav>
          </div>

          {/* Editorial Poem Card */}
          <article className="apple-glass devocional-book-card relative overflow-hidden rounded-2xl border border-[#9671F6]/30 px-6 py-8 sm:px-11 sm:py-11">
            <div className="devocional-book-card__glow" aria-hidden="true" />

            <AnimatePresence mode="wait">
              <motion.div
                key={currentPoem.id}
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ type: "spring", duration: 0.36, bounce: 0 }}
                className="relative z-10 flex flex-col items-center text-center"
              >
                <span
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#BCA6FF]/30 bg-[#4B2E83]/35 text-[#DDD0FF]"
                  aria-hidden="true"
                >
                  <Feather size={18} strokeWidth={1.3} />
                </span>

                {(currentPoem.subtitle || currentPoem.date) && (
                  <p className="mt-5 font-mono text-[0.62rem] uppercase tracking-[0.18em] text-[#BCA6FF]">
                    {[currentPoem.date, currentPoem.subtitle]
                      .filter(Boolean)
                      .join(" • ")}
                  </p>
                )}

                <h2 className="mt-3 font-serif text-[clamp(1.85rem,4.2vw,2.9rem)] leading-[1.08] tracking-[-0.02em] text-[#F5F2FF] text-balance">
                  {currentPoem.title}
                </h2>

                <div className="devotional-divider my-6" aria-hidden="true">
                  <span />
                </div>

                <div className="w-full max-w-[42ch] space-y-5 font-serif text-[clamp(1.16rem,2.35vw,1.44rem)] leading-[1.72] tracking-[-0.005em] text-[#F5F2FF]/92 text-pretty">
                  {currentPoem.verses.split(/\n\s*\n/).map((stanza, idx) => (
                    <p key={idx} className="whitespace-pre-line">
                      {stanza}
                    </p>
                  ))}
                </div>

                {/* Tactile Actions: Bookmark & Copy Excerpt */}
                <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
                  <motion.button
                    type="button"
                    onClick={() => toggleFavoritePoem(currentPoem.id)}
                    aria-pressed={isFavorited}
                    whileTap={reduceMotion ? undefined : { scale: 0.96 }}
                    transition={{ type: "spring", duration: 0.3, bounce: 0 }}
                    className={`inline-flex min-h-[42px] items-center gap-2 rounded-full border px-4 py-2 font-mono text-[0.62rem] uppercase tracking-[0.13em] transition-colors cursor-pointer ${isFavorited
                      ? "border-[#9671F6]/60 bg-[#6C44D9]/30 text-[#F5F2FF]"
                      : "border-[#BCA6FF]/20 bg-[#4B2E83]/20 text-[#DDD0FF] hover:border-[#9671F6]/45 hover:text-[#F5F2FF]"
                      }`}
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {isFavorited ? (
                        <motion.span
                          key="fav-on"
                          initial={reduceMotion ? false : { opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.9 }}
                          transition={{ duration: 0.14 }}
                        >
                          <BookmarkCheck size={14} strokeWidth={1.5} aria-hidden="true" />
                        </motion.span>
                      ) : (
                        <motion.span
                          key="fav-off"
                          initial={reduceMotion ? false : { opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.9 }}
                          transition={{ duration: 0.14 }}
                        >
                          <Bookmark size={14} strokeWidth={1.5} aria-hidden="true" />
                        </motion.span>
                      )}
                    </AnimatePresence>
                    <span>{isFavorited ? "Verso guardado" : "Guardar poesia"}</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    onClick={() => void handleCopyPoem(currentPoem)}
                    whileTap={reduceMotion ? undefined : { scale: 0.96 }}
                    transition={{ type: "spring", duration: 0.3, bounce: 0 }}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#BCA6FF]/20 bg-[#4B2E83]/20 px-4 py-2 font-mono text-[0.62rem] uppercase tracking-[0.13em] text-[#DDD0FF] transition-colors hover:border-[#9671F6]/45 hover:text-[#F5F2FF] cursor-pointer"
                  >
                    {isCopied ? (
                      <Check size={14} strokeWidth={1.6} aria-hidden="true" className="text-[#BCA6FF]" />
                    ) : (
                      <Copy size={14} strokeWidth={1.5} aria-hidden="true" />
                    )}
                    <span className={isCopied ? "text-[#F5F2FF]" : ""}>
                      {isCopied ? "Poesia copiada" : "Copiar texto"}
                    </span>
                  </motion.button>
                </div>

                {/* Pagination Controls inside Card */}
                {totalPoems > 1 && (
                  <div className="mt-7 flex w-full items-center justify-between gap-3 border-t border-[#BCA6FF]/15 pt-5">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveIndex((prev) => (prev - 1 + totalPoems) % totalPoems)
                      }
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#BCA6FF]/20 bg-[#4B2E83]/20 px-4 py-2 font-mono text-[0.62rem] uppercase tracking-[0.13em] text-[#DDD0FF] transition-colors hover:border-[#9671F6]/45 hover:text-[#F5F2FF] active:scale-[0.97] cursor-pointer"
                    >
                      <ArrowLeft size={13} strokeWidth={1.6} aria-hidden="true" />
                      <span>Anterior</span>
                    </button>

                    <span className="font-mono text-[0.6rem] uppercase tracking-[0.16em] text-[#BCA6FF]/80">
                      {SITE_CONFIG.coupleNames}
                    </span>

                    <button
                      type="button"
                      onClick={() => setActiveIndex((prev) => (prev + 1) % totalPoems)}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#9671F6]/50 bg-[#6C44D9]/25 px-4 py-2 font-mono text-[0.62rem] uppercase tracking-[0.13em] text-[#F5F2FF] transition-colors hover:bg-[#6C44D9]/40 active:scale-[0.97] cursor-pointer"
                    >
                      <span>Próxima</span>
                      <ArrowRight size={13} strokeWidth={1.6} aria-hidden="true" />
                    </button>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </article>
        </motion.div>
      </div>
    </section>
  );
}
