"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Feather, Gift, Sparkles } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { ChapterExperience } from "@/components/chapter-experience";
import { ScratchPuzzleBoard } from "@/components/ScratchPuzzleBoard";
import { useScratchProgress } from "@/context/ScratchProgressContext";
import { CHAPTER_IDS, SITE_CONFIG, type ChapterId } from "@/config/proposal";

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
  return CHAPTER_IDS.includes(normalized as ChapterId);
}

export default function Home() {
  const reduceMotion = useReducedMotion();
  const { originChapterId } = useScratchProgress();
  const [activeHashChapter, setActiveHashChapter] = useState<boolean | null>(
    null,
  );

  useEffect(() => {
    const syncMode = () => {
      setActiveHashChapter(isChapterHash(window.location.hash));
    };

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

    syncMode();
    window.addEventListener("hashchange", syncMode);
    window.addEventListener("popstate", syncMode);
    return () => {
      window.removeEventListener("hashchange", syncMode);
      window.removeEventListener("popstate", syncMode);
    };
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
    <main className="relative min-h-[100dvh] overflow-x-clip bg-[#0a0a0d] px-5 py-12 sm:px-10 sm:py-16">
      <div className="grain-overlay" aria-hidden="true" />

      <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-col gap-12">
        <motion.header
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE_OUT }}
          className="text-center"
        >
          <p className="eyebrow inline-flex items-center gap-2 uppercase tracking-[0.2em]">
            <Sparkles size={13} strokeWidth={1.6} aria-hidden="true" />
            {SITE_CONFIG.coupleNames} • Surpresa Progressiva
          </p>
          <h1 className="display-title mt-4 text-[clamp(2.4rem,6vw,4.5rem)] leading-[1.02] tracking-[-0.03em] text-balance">
            Revele cada parte da nossa história
          </h1>
          <p className="body-copy mx-auto mt-4 max-w-xl text-center">
            Cada tag NFC dos presentes libera uma nova parte da imagem para você
            raspar. Seu progresso fica salvo automaticamente.
          </p>
        </motion.header>

        <section aria-label="Tabuleiro da raspadinha progressiva">
          <ScratchPuzzleBoard />
        </section>

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: reduceMotion ? 0 : 0.14, ease: EASE_OUT }}
          className="flex justify-center"
        >
          <Link
            href="/#poesias"
            onClick={() => setActiveHashChapter(true)}
            className="group inline-flex min-h-[42px] items-center gap-2 rounded-full border border-white/[0.08] bg-[#17131d]/75 px-4 py-2 font-mono text-[0.65rem] uppercase tracking-[0.15em] text-[#E5CC9D] shadow-[0_12px_30px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md transition-[border-color,background-color,transform] duration-200 hover:border-amber-500/35 hover:bg-[#17131d] active:scale-[0.97]"
          >
            <Feather size={13} strokeWidth={1.6} aria-hidden="true" />
            <span>Coletânea de Poesias</span>
            <ArrowUpRight
              size={13}
              strokeWidth={1.6}
              aria-hidden="true"
              className="text-[#b9b1bb] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#E5CC9D]"
            />
          </Link>
        </motion.div>

        {originRoute && (
          <section
            aria-labelledby="gift-routes-title"
            className="border-t border-white/[0.08] pt-8"
          >
            <div className="mx-auto flex w-full max-w-md flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="gift-routes-title"
                  className="inline-flex items-center gap-2 font-mono text-[0.68rem] uppercase tracking-[0.16em] text-[#E5CC9D]"
                >
                  <Gift size={14} strokeWidth={1.5} aria-hidden="true" />
                  Capítulo do Presente (NFC)
                </h2>
                <span className="text-xs text-[#b9b1bb]/80">
                  Voltar à leitura
                </span>
              </div>

              <nav aria-label="Capítulo atual do presente">
                <Link
                  href={`/#${originRoute.id}`}
                  onClick={() => setActiveHashChapter(true)}
                  className="group flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#17131d]/70 px-5 py-4 backdrop-blur-md transition-colors hover:border-amber-500/35 hover:bg-[#17131d]"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-[0.62rem] uppercase tracking-[0.16em] text-[#D4AF37]">
                      Capítulo {originRoute.chapter} • {originRoute.title}
                    </span>
                    <p className="mt-1 font-serif text-xl text-[#f4f0eb]">
                      {originRoute.title}
                    </p>
                    <p className="truncate text-xs text-[#b9b1bb]">
                      {originRoute.subtitle}
                    </p>
                  </div>
                  <ArrowUpRight
                    size={16}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    className="shrink-0 text-[#b9b1bb] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#E5CC9D]"
                  />
                </Link>
              </nav>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
