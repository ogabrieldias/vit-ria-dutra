"use client";

import { useState } from "react";
import { BookOpen, Bookmark, BookmarkCheck } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SITE_CONFIG } from "@/config/proposal";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

export function DevocionalBookSection() {
  const reduceMotion = useReducedMotion();
  const [isMarked, setIsMarked] = useState(false);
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

          <article className="devocional-book-card relative overflow-hidden rounded-2xl border border-amber-500/20 bg-[#17131d]/75 backdrop-blur-md px-6 py-8 sm:px-10 sm:py-10">
            <div className="devocional-book-card__glow" aria-hidden="true" />

            <div className="relative z-10 flex flex-col items-center text-center">
              <span
                className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-amber-500/25 bg-amber-500/[0.06] text-[#E5CC9D]"
                aria-hidden="true"
              >
                <BookOpen size={20} strokeWidth={1.25} />
              </span>

              <p className="mt-6 max-w-[46ch] font-sans text-[clamp(0.95rem,1.25vw,1.06rem)] leading-[1.85] text-[#f4f0eb]/85">
                {devocionalBook.dedication}
              </p>

              <div className="devotional-divider my-7" aria-hidden="true">
                <span />
              </div>

              <div className="w-full flex flex-col items-center">
                <motion.button
                  type="button"
                  onClick={() => setIsMarked((prev) => !prev)}
                  aria-expanded={isMarked}
                  aria-controls="devocional-bookmark-note"
                  whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                  whileHover={reduceMotion ? undefined : { y: -1 }}
                  transition={{ type: "spring", duration: 0.35, bounce: 0 }}
                  className={`inline-flex min-h-[44px] items-center justify-center gap-2.5 rounded-full border px-5 py-2.5 text-sm font-medium transition-colors duration-200 cursor-pointer ${
                    isMarked
                      ? "border-amber-500/45 bg-amber-500/15 text-[#E5CC9D]"
                      : "border-white/10 bg-white/[0.04] text-[#f4f0eb] hover:border-amber-500/30 hover:bg-amber-500/[0.08]"
                  }`}
                >
                  {isMarked ? (
                    <BookmarkCheck size={16} strokeWidth={1.4} aria-hidden="true" />
                  ) : (
                    <Bookmark size={16} strokeWidth={1.4} aria-hidden="true" />
                  )}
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
                      className="mt-5 w-full rounded-xl border border-amber-500/20 bg-[#0A0A0D]/60 px-5 py-4 text-center"
                    >
                      <p className="font-mono text-[0.65rem] uppercase tracking-[0.16em] text-[#D4AF37]">
                        Propósito • {SITE_CONFIG.coupleNames}
                      </p>
                      <p className="mt-2.5 font-serif text-[clamp(1.12rem,2vw,1.35rem)] leading-[1.55] text-[#D8BFEA] text-pretty">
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
