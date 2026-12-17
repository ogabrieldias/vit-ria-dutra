"use client";

import { useSyncExternalStore } from "react";
import { BookOpen, Bookmark, BookmarkCheck } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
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

export function DevocionalBookSection() {
  const reduceMotion = useReducedMotion();
  const isMarked = useSyncExternalStore(
    subscribeBookmark,
    readBookmarkSnapshot,
    getServerBookmarkSnapshot,
  );
  const { devocionalBook } = SITE_CONFIG;

  return (
    <section
      id={devocionalBook.id}
      className="experience-section devocional-book-section min-h-[100dvh] scroll-mt-0"
      aria-labelledby="devocional-book-title"
    >
      <div className="grain-overlay" aria-hidden="true" />

      <div className="section-inner flex flex-col items-center">
        <motion.div
          className="w-full max-w-xl"
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: EASE_OUT }}
        >
          <header className="text-center mb-8">
            <p className="eyebrow uppercase tracking-[0.22em]">
              {devocionalBook.badge}
            </p>
            <h1
              id="devocional-book-title"
              className="display-title mt-5 text-[clamp(2.35rem,5.4vw,4.15rem)] leading-[1.03] tracking-[-0.03em] text-balance"
            >
              {devocionalBook.title}
            </h1>
          </header>

          <article className="apple-glass devocional-book-card relative overflow-hidden rounded-2xl border border-[#9671F6]/30 px-6 py-8 sm:px-10 sm:py-10">
            <div className="devocional-book-card__glow" aria-hidden="true" />

            <div className="relative z-10 flex flex-col items-center text-center">
              <span
                className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#BCA6FF]/30 bg-[#4B2E83]/35 text-[#DDD0FF]"
                aria-hidden="true"
              >
                <BookOpen size={20} strokeWidth={1.25} />
              </span>

              <p className="mt-5 font-mono text-[0.6rem] uppercase tracking-[0.18em] text-[#BCA6FF]">
                Dedicatória do Livro
              </p>

              <div className="mt-3 max-w-[44ch] space-y-3 font-sans text-[clamp(0.95rem,1.25vw,1.06rem)] leading-[1.82] text-[#F5F2FF]/90">
                {devocionalBook.dedication.split(/\n\s*\n/).map((paragraph, idx) => (
                  <p key={idx} className="whitespace-pre-line">
                    {paragraph}
                  </p>
                ))}
              </div>

              <div className="devotional-divider my-7" aria-hidden="true">
                <span />
              </div>

              <div className="w-full flex flex-col items-center">
                <motion.button
                  type="button"
                  onClick={() => toggleBookmarkPersisted(!isMarked)}
                  aria-expanded={isMarked}
                  aria-controls="devocional-bookmark-note"
                  whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                  transition={{ type: "spring", duration: 0.35, bounce: 0 }}
                  className={`inline-flex min-h-[44px] items-center justify-center gap-2.5 rounded-full border px-5 py-2.5 text-sm font-medium shadow-[inset_0_1px_0_rgba(245,242,255,0.08)] transition-colors duration-200 cursor-pointer ${isMarked
                    ? "border-[#9671F6]/60 bg-[#6C44D9]/30 text-[#F5F2FF]"
                    : "border-[#BCA6FF]/20 bg-[#4B2E83]/25 text-[#DDD0FF] hover:border-[#9671F6]/45 hover:text-[#F5F2FF]"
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
                      initial={
                        reduceMotion
                          ? { opacity: 0 }
                          : { opacity: 0, y: 10 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      exit={
                        reduceMotion
                          ? { opacity: 0 }
                          : { opacity: 0, y: -6 }
                      }
                      transition={{ duration: 0.32, ease: EASE_OUT }}
                      className="mt-5 w-full rounded-xl border border-[#9671F6]/30 bg-[#08060f]/75 px-5 py-4 text-center"
                    >
                      <p className="font-mono text-[0.65rem] uppercase tracking-[0.16em] text-[#BCA6FF]">
                        Propósito • {SITE_CONFIG.coupleNames}
                      </p>
                      <p className="mt-2.5 font-serif text-[clamp(1.12rem,2vw,1.35rem)] leading-[1.55] text-[#DDD0FF] text-pretty">
                        “{devocionalBook.prayerOrNote}”
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </article>
        </motion.div>
      </div>

      <span className="section-index" aria-hidden="true">
        03 <span /> 05
      </span>
    </section>
  );
}
