"use client";

import { useEffect, useSyncExternalStore } from "react";
import { ArrowLeft } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { HeroBuque } from "@/components/sections/hero-buque";
import { DevocionalSection } from "@/components/sections/devocional-section";
import { DevocionalBookSection } from "@/components/DevocionalBookSection";
import { GirassolGallery } from "@/components/sections/girassol-gallery";
import { ProposalFinale } from "@/components/sections/proposal-finale";
import { AllianceCertificate } from "@/components/alliance-certificate";
import { PoemsSection } from "@/components/sections/poems-section";
import { SectionNavigation, useChaptersNavAuth } from "@/components/section-navigation";
import { useScratchProgress } from "@/context/ScratchProgressContext";
import { CHAPTER_IDS, HASH_ALIASES, type ChapterId } from "@/config/proposal";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const SCRATCH_CHAPTER_IDS: ReadonlySet<ChapterId> = new Set([
  "buque",
  "versiculo",
  "devocional",
  "girassol",
]);

/**
 * Capítulos vinculados às 4 peças da raspadinha (via openChapterScratch):
 * - #buque      -> Peça 1 (Buquê)
 * - #girassol   -> Peça 2 (Girassol)
 * - #versiculo  -> Peça 3 (Versículo) (alias #versiculos)
 * - #devocional -> Peça 4 (Devocional)
 * #alianca, #certificado e #poemas (alias #poesias) operam de forma independente.
 */
function resolveChapterFromHash(hash: string): ChapterId {
  const normalized = hash.replace(/^#/, "").trim().toLowerCase();
  const aliased = HASH_ALIASES[normalized] ?? normalized;
  return CHAPTER_IDS.includes(aliased as ChapterId)
    ? (aliased as ChapterId)
    : "buque";
}

function subscribeToHash(onChange: () => void): () => void {
  window.addEventListener("hashchange", onChange);
  window.addEventListener("popstate", onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener("popstate", onChange);
  };
}

function getClientChapterSnapshot(): ChapterId {
  return resolveChapterFromHash(window.location.hash);
}

function getServerChapterSnapshot(): ChapterId | null {
  return null;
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
    case "poemas":
      return <PoemsSection />;
  }
}

export function ChapterExperience() {
  const reduceMotion = useReducedMotion();
  const isNavAuthenticated = useChaptersNavAuth();
  const { openChapterScratch } = useScratchProgress();
  const activeChapter = useSyncExternalStore(
    subscribeToHash,
    getClientChapterSnapshot,
    getServerChapterSnapshot,
  );

  const showScratchButton =
    !isNavAuthenticated &&
    activeChapter !== null &&
    SCRATCH_CHAPTER_IDS.has(activeChapter);

  useEffect(() => {
    if (!activeChapter) return;
    if (SCRATCH_CHAPTER_IDS.has(activeChapter)) {
      openChapterScratch(activeChapter);
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [activeChapter, openChapterScratch]);

  return (
    <>
      <a className="skip-link" href={`#${activeChapter ?? "buque"}`}>
        Pular para o conteúdo
      </a>
      {showScratchButton && activeChapter && (
        <a
          href="#raspadinha"
          onClick={() => openChapterScratch(activeChapter)}
          className="apple-glass group fixed top-4 left-4 z-30 inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#BCA6FF]/22 px-4 py-2 font-mono text-[0.65rem] uppercase tracking-[0.14em] text-[#DDD0FF] transition-[border-color,color,transform] duration-200 hover:border-[#9671F6]/55 hover:text-[#F5F2FF] active:scale-[0.97]"
        >
          <ArrowLeft
            size={13}
            strokeWidth={1.7}
            aria-hidden="true"
            className="text-[#BCA6FF] transition-transform duration-200 group-hover:-translate-x-0.5"
          />
          <span>Raspadinha</span>
        </a>
      )}
      {activeChapter && <SectionNavigation currentChapter={activeChapter} />}
      <main className="experience-main">
        {activeChapter === null ? (
          <div className="chapter-boot" aria-busy="true" />
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={activeChapter}
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: 0.28, ease: EASE_OUT }}
            >
              {renderChapter(activeChapter)}
            </motion.div>
          </AnimatePresence>
        )}
      </main>
    </>
  );
}
