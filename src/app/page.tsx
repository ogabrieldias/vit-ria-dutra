"use client";

import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowUpRight, Feather, Gift } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { ChapterExperience } from "@/components/chapter-experience";
import { ScratchPuzzleBoard } from "@/components/ScratchPuzzleBoard";
import { SectionNavigation } from "@/components/section-navigation";
import { useScratchProgress } from "@/context/ScratchProgressContext";
import {
  CHAPTER_IDS,
  HASH_ALIASES,
  SITE_CONFIG,
  type ChapterId,
} from "@/config/proposal";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const GIFT_ROUTES: ReadonlyArray<{
  id: ChapterId;
  chapter: string;
  title: string;
  subtitle: string;
}> = [
    {
      id: "buque",
      chapter: "01",
      title: "Buquê",
      subtitle: "O início da nossa história",
    },
    {
      id: "versiculo",
      chapter: "02",
      title: "Versículo",
      subtitle: "Eclesiastes 4:9-12",
    },
    {
      id: "devocional",
      chapter: "03",
      title: "Devocional",
      subtitle: "Nossa caminhada diária",
    },
    {
      id: "girassol",
      chapter: "04",
      title: "Girassol",
      subtitle: "Um pouco da sua luz",
    },
    {
      id: "alianca",
      chapter: "05",
      title: "Aliança",
      subtitle: "O próximo capítulo",
    },
  ];

function isChapterHash(hash: string): boolean {
  const normalized = hash.replace(/^#/, "").trim().toLowerCase();
  if (!normalized || normalized === "raspadinha") return false;
  const aliased = HASH_ALIASES[normalized] ?? normalized;
  return CHAPTER_IDS.includes(aliased as ChapterId);
}

function subscribeHashMode(onChange: () => void): () => void {
  window.addEventListener("hashchange", onChange);
  window.addEventListener("popstate", onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener("popstate", onChange);
  };
}

function getClientHashChapterSnapshot(): boolean {
  return isChapterHash(window.location.hash);
}

function getServerHashChapterSnapshot(): null {
  return null;
}

export default function Home() {
  const reduceMotion = useReducedMotion();
  const { originChapterId, isAllCompleted } = useScratchProgress();
  const activeHashChapter = useSyncExternalStore(
    subscribeHashMode,
    getClientHashChapterSnapshot,
    getServerHashChapterSnapshot,
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlResetSecret = params.get("reset");
    if (urlResetSecret && !isChapterHash(window.location.hash)) {
      const cleanUrl = `${window.location.pathname}${window.location.hash}`;
      window.history.replaceState(null, "", cleanUrl);
      void fetch("/api/proposal", {
        method: "DELETE",
        headers: { "x-reset-secret": urlResetSecret },
      }).then((res) => {
        if (res.ok) {
          try {
            window.localStorage.removeItem("proposal-acceptance:v1");
          } catch {
            // Ignore storage errors
          }
        }
      });
    }
  }, []);

  if (activeHashChapter === null) {
    return <main className="chapter-boot" aria-busy="true" />;
  }

  if (activeHashChapter) {
    return <ChapterExperience />;
  }

  const originRoute = originChapterId
    ? GIFT_ROUTES.find((item) => item.id === originChapterId) ?? null
    : null;

  return (
    <main className="relative min-h-[100dvh] overflow-x-clip bg-night px-4 pt-20 pb-14 sm:px-10 sm:pt-24 sm:pb-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 50% 12%, color-mix(in srgb, var(--plum) 34%, transparent), transparent 52%), radial-gradient(ellipse at 85% 82%, color-mix(in srgb, var(--violet) 14%, transparent), transparent 44%)",
        }}
      />
      <div className="grain-overlay" aria-hidden="true" />
      <SectionNavigation currentChapter="raspadinha" />

      <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-col gap-8 sm:gap-11">
        <motion.header
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.52, ease: EASE_OUT }}
          className="text-center"
        >
          <p className="eyebrow inline-flex items-center gap-3 uppercase tracking-[0.2em]">
            <span aria-hidden="true" className="hidden h-px w-8 bg-gradient-to-r from-transparent to-lavender/60 sm:block" />
            {SITE_CONFIG.coupleNames} • Surpresa Progressiva
            <span aria-hidden="true" className="hidden h-px w-8 bg-gradient-to-l from-transparent to-lavender/60 sm:block" />
          </p>
          <h1 className="display-title mt-4 text-[clamp(2.2rem,6.5vw,4.5rem)] leading-[1.02] tracking-[-0.03em] text-balance">
            Revele cada parte da nossa história
          </h1>
          <p className="body-copy mx-auto mt-3.5 max-w-xl text-center">
            Cada presente com tag NFC libera uma parte desta foto para você
            raspar. Seu progresso fica salvo automaticamente.
          </p>
        </motion.header>

        <motion.section
          aria-label="Tabuleiro da raspadinha progressiva"
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.56, delay: reduceMotion ? 0 : 0.08, ease: EASE_OUT }}
        >
          <ScratchPuzzleBoard />
        </motion.section>

        {isAllCompleted && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: reduceMotion ? 0 : 0.14, ease: EASE_OUT }}
            className="flex justify-center"
          >
            <Link
              href="/#poemas"
              className="group inline-flex min-h-[44px] items-center gap-2 rounded-full border border-lavender/25 bg-plum/25 px-4.5 py-2 font-mono text-[0.65rem] uppercase tracking-[0.15em] text-muted transition-[border-color,color,transform] duration-200 hover:border-orchid/55 hover:text-mist active:scale-[0.97]"
            >
              <Feather size={13} strokeWidth={1.6} aria-hidden="true" className="text-lavender" />
              <span>Coletânea de Poemas</span>
              <ArrowUpRight
                size={13}
                strokeWidth={1.6}
                aria-hidden="true"
                className="text-lavender transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-mist"
              />
            </Link>
          </motion.div>
        )}

        {originRoute && (
          <motion.section
            aria-labelledby="gift-routes-title"
            className="border-t border-lavender/15 pt-8"
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: reduceMotion ? 0 : 0.16, ease: EASE_OUT }}
          >
            <div className="mx-auto flex w-full max-w-md flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="gift-routes-title"
                  className="inline-flex items-center gap-2 font-mono text-[0.68rem] uppercase tracking-[0.16em] text-lavender"
                >
                  <Gift size={14} strokeWidth={1.5} aria-hidden="true" className="text-orchid" />
                  Capítulo do Presente (NFC)
                </h2>
                <span className="text-xs text-muted/80">
                  Voltar à leitura
                </span>
              </div>

              <nav aria-label="Capítulo atual do presente">
                <Link
                  href={`/#${originRoute.id}`}
                  className="group flex min-h-[72px] items-center justify-between gap-4 rounded-xl border border-lavender/20 bg-surface/70 px-5 py-4 transition-[border-color,transform,box-shadow] duration-200 hover:border-orchid/55 active:scale-[0.985]"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-[0.62rem] uppercase tracking-[0.16em] text-orchid">
                      Capítulo {originRoute.chapter} • {originRoute.title}
                    </span>
                    <p className="mt-1 font-serif text-xl text-mist">
                      {originRoute.title}
                    </p>
                    <p className="truncate text-xs text-muted">
                      {originRoute.subtitle}
                    </p>
                  </div>
                  <ArrowUpRight
                    size={16}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    className="shrink-0 text-lavender transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-mist"
                  />
                </Link>
              </nav>
            </div>
          </motion.section>
        )}
      </div>
    </main>
  );
}
