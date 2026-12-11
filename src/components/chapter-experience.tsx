"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { HeroBuque } from "@/components/sections/hero-buque";
import { DevocionalSection } from "@/components/sections/devocional-section";
import { DevocionalBookSection } from "@/components/DevocionalBookSection";
import { GirassolGallery } from "@/components/sections/girassol-gallery";
import { ProposalFinale } from "@/components/sections/proposal-finale";
import { AllianceCertificate } from "@/components/alliance-certificate";
import { PoemsSection } from "@/components/sections/poems-section";
import { useScratchProgress } from "@/context/ScratchProgressContext";
import { CHAPTER_IDS, type ChapterId } from "@/config/proposal";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/**
 * Capítulos vinculados às 4 peças da raspadinha (via openChapterScratch):
 * - #buque      -> Peça 1 (Buquê)
 * - #girassol   -> Peça 2 (Girassol)
 * - #versiculo  -> Peça 3 (Versículo)
 * - #devocional -> Peça 4 (Devocional)
 * Nota: #alianca possui fluxo próprio de Certificado de Compromisso (sem peça na raspadinha).
 */

function resolveChapterFromHash(hash: string): ChapterId {
  const normalized = hash.replace(/^#/, "").trim().toLowerCase();
  return CHAPTER_IDS.includes(normalized as ChapterId)
    ? (normalized as ChapterId)
    : "buque";
}

function renderChapter(chapter: ChapterId) {
  switch (chapter) {
    case "buque":
      return <HeroBuque />;
    case "versiculo":
      return <DevocionalSection />;
    case "devocional":
      return <DevocionalBookSection />;
    case "girassol":
      return <GirassolGallery />;
    case "alianca":
      return <ProposalFinale />;
    case "certificado":
      return <AllianceCertificate />;
    case "poesias":
      return <PoemsSection />;
  }
}

export function ChapterExperience() {
  const reduceMotion = useReducedMotion();
  const { openChapterScratch } = useScratchProgress();
  const [activeChapter, setActiveChapter] = useState<ChapterId | null>(null);

  useEffect(() => {
    const syncChapter = () => {
      const nextChapter = resolveChapterFromHash(window.location.hash);
      if (nextChapter !== "certificado" && nextChapter !== "poesias") {
        openChapterScratch(nextChapter);
      }
      setActiveChapter(nextChapter);
      window.scrollTo({ top: 0, behavior: "instant" });
    };

    syncChapter();
    window.addEventListener("hashchange", syncChapter);
    return () => window.removeEventListener("hashchange", syncChapter);
  }, [openChapterScratch]);

  return (
    <>
      <a className="skip-link" href={`#${activeChapter ?? "buque"}`}>
        Pular para o conteúdo
      </a>
      <a
        href="#raspadinha"
        onClick={() => {
          if (
            activeChapter &&
            activeChapter !== "certificado" &&
            activeChapter !== "poesias"
          ) {
            openChapterScratch(activeChapter);
          }
        }}
        className="fixed top-4 left-4 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#17131d]/80 px-3.5 py-1.5 font-mono text-[0.65rem] uppercase tracking-[0.14em] text-[#E5CC9D] backdrop-blur-md transition-colors hover:border-amber-500/40 hover:bg-[#17131d]"
      >
        ← Raspadinha
      </a>
      <main className="experience-main">
        {activeChapter === null ? (
          <div className="chapter-boot" aria-busy="true" />
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={activeChapter}
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0 }}
              transition={{ duration: 0.25, ease: EASE_OUT }}
            >
              {renderChapter(activeChapter)}
            </motion.div>
          </AnimatePresence>
        )}
      </main>
    </>
  );
}
