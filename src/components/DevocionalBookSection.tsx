"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ThreeStrandCord } from "@/components/three-strand-cord";
import { SITE_CONFIG } from "@/config/proposal";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const BOOKMARK_STORAGE_KEY = "devocional-bookmark:v1";

const bookmarkListeners = new Set<() => void>();

function readBookmarkSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(BOOKMARK_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getServerBookmarkSnapshot(): boolean {
  return false;
}

function subscribeBookmark(callback: () => void): () => void {
  bookmarkListeners.add(callback);
  const onStorage = (event: StorageEvent) => {
    if (event.key === BOOKMARK_STORAGE_KEY || event.key === null) {
      callback();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    bookmarkListeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function toggleBookmarkPersisted(nextValue: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (nextValue) {
      window.localStorage.setItem(BOOKMARK_STORAGE_KEY, "1");
    } else {
      window.localStorage.removeItem(BOOKMARK_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
  bookmarkListeners.forEach((listener) => listener());
}

/** Trechos que recebem um destaque discreto (só estilo; o texto não é alterado). */
const DEDICATION_HIGHLIGHT = "uma fé viva e um amor com raízes firmes";
const PRAYER_HIGHLIGHT = "alicerce de cada conversa, decisão e sonho";

function withHighlight(text: string, phrase: string): ReactNode {
  const at = text.indexOf(phrase);
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <span className="text-mist underline decoration-orchid/55 decoration-1 underline-offset-[7px]">
        {phrase}
      </span>
      {text.slice(at + phrase.length)}
    </>
  );
}

export function DevocionalBookSection() {
  const reduceMotion = useReducedMotion();
  const isMarked = useSyncExternalStore(
    subscribeBookmark,
    readBookmarkSnapshot,
    getServerBookmarkSnapshot,
  );
  const { devocionalBook } = SITE_CONFIG;
  const paragraphs = devocionalBook.dedication.split(/\n\s*\n/);

  /** Entrada em cascata: cada bloco sobe suavemente depois do anterior. */
  const rise = (delay: number) => ({
    initial: reduceMotion ? (false as const) : { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.75, delay: reduceMotion ? 0 : delay, ease: EASE_OUT },
  });

  return (
    <section
      id={devocionalBook.id}
      className="experience-section devocional-book-section min-h-[100dvh] scroll-mt-0"
      aria-labelledby="devocional-book-title"
    >
      <div className="grain-overlay" aria-hidden="true" />

      <div className="section-inner relative z-10 flex flex-col items-center">
        <div className="w-full max-w-xl">
          <header className="mb-9 text-center">
            <motion.p className="eyebrow uppercase tracking-[0.22em]" {...rise(0.05)}>
              {devocionalBook.badge}
            </motion.p>
            <motion.h1
              id="devocional-book-title"
              className="display-title mt-5 text-[clamp(2.35rem,5.4vw,4.15rem)] leading-[1.03] tracking-[-0.03em] text-balance"
              {...rise(0.15)}
            >
              {devocionalBook.title}
            </motion.h1>
          </header>

          <motion.article
            className="relative overflow-hidden rounded-[1.25rem] border border-lavender/20 bg-surface/85 px-7 py-11 shadow-[0_30px_70px_-36px_color-mix(in_srgb,var(--deep)_90%,transparent)] sm:px-12 sm:py-14"
            {...rise(0.3)}
          >
            <div className="devocional-book-card__glow" aria-hidden="true" />
            <div
              className="pointer-events-none absolute inset-2.5 rounded-[0.95rem] border border-lavender/10"
              aria-hidden="true"
            />

            {/* marcador de página: desce ao marcar o início da leitura */}
            <AnimatePresence initial={false}>
              {isMarked && (
                <motion.span
                  key="ribbon"
                  aria-hidden="true"
                  className="absolute top-0 right-6 block h-[4.4rem] w-5 origin-top sm:right-9"
                  style={{
                    background: "linear-gradient(180deg, var(--orchid), var(--violet))",
                    clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%)",
                  }}
                  initial={reduceMotion ? { opacity: 0 } : { scaleY: 0 }}
                  animate={{ opacity: 1, scaleY: 1 }}
                  exit={reduceMotion ? { opacity: 0 } : { scaleY: 0 }}
                  transition={{ duration: 0.55, ease: EASE_OUT }}
                />
              )}
            </AnimatePresence>

            <div className="relative z-10 flex flex-col items-center text-center">
              <motion.p
                className="flex items-center gap-3 font-mono text-[0.68rem] uppercase tracking-[0.2em] text-lavender"
                {...rise(0.45)}
              >
                <span aria-hidden="true" className="h-px w-7 bg-lavender/40" />
                Dedicatória do Livro
                <span aria-hidden="true" className="h-px w-7 bg-lavender/40" />
              </motion.p>

              <div className="mt-8 max-w-[34ch] space-y-6">
                {paragraphs.map((paragraph, idx) => (
                  <motion.p
                    key={idx}
                    className={
                      idx === 0
                        ? "font-serif text-[clamp(1.55rem,3.2vw,1.9rem)] leading-[1.3] text-mist text-balance"
                        : "font-serif text-[clamp(1.2rem,2.3vw,1.38rem)] leading-[1.75] text-muted text-pretty"
                    }
                    {...rise(0.55 + idx * 0.12)}
                  >
                    {idx === 0 ? paragraph : withHighlight(paragraph, DEDICATION_HIGHLIGHT)}
                  </motion.p>
                ))}
              </div>

              <motion.div className="mt-10 flex w-full flex-col items-center" {...rise(0.85)}>
                <ThreeStrandCord className="mb-8 w-40" />

                <motion.button
                  type="button"
                  onClick={() => toggleBookmarkPersisted(!isMarked)}
                  aria-expanded={isMarked}
                  aria-controls="devocional-bookmark-note"
                  whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                  transition={{ type: "spring", duration: 0.35, bounce: 0 }}
                  className={`inline-flex min-h-[46px] items-center justify-center gap-2.5 rounded-full border px-6 py-2.5 text-sm font-medium transition-colors duration-200 cursor-pointer ${
                    isMarked
                      ? "border-orchid/60 bg-violet/30 text-mist"
                      : "border-lavender/25 bg-plum/25 text-muted hover:border-orchid/45 hover:text-mist"
                  }`}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {isMarked ? (
                      <motion.span
                        key="checked"
                        initial={reduceMotion ? false : { opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.14, ease: EASE_OUT }}
                      >
                        <BookmarkCheck size={16} strokeWidth={1.4} aria-hidden="true" />
                      </motion.span>
                    ) : (
                      <motion.span
                        key="unchecked"
                        initial={reduceMotion ? false : { opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.14, ease: EASE_OUT }}
                      >
                        <Bookmark size={16} strokeWidth={1.4} aria-hidden="true" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                  <span>
                    {isMarked ? devocionalBook.markedLabel : devocionalBook.buttonLabel}
                  </span>
                </motion.button>

                <AnimatePresence initial={false}>
                  {isMarked && (
                    <motion.div
                      id="devocional-bookmark-note"
                      key="bookmark-note"
                      className="w-full overflow-hidden"
                      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                      transition={{ duration: 0.6, ease: EASE_OUT }}
                    >
                      <div className="mt-9 border-t border-lavender/15 pt-8 text-center">
                        <p className="font-mono text-[0.68rem] uppercase tracking-[0.18em] text-lavender">
                          Propósito • {SITE_CONFIG.coupleNames}
                        </p>
                        <p className="mx-auto mt-4 max-w-[32ch] font-serif text-[clamp(1.25rem,2.4vw,1.5rem)] leading-[1.6] text-muted text-pretty">
                          “{withHighlight(devocionalBook.prayerOrNote, PRAYER_HIGHLIGHT)}”
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </div>
          </motion.article>
        </div>
      </div>

      <span className="section-index" aria-hidden="true">
        03 <span /> 05
      </span>
    </section>
  );
}
