"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { HeroBuque } from "@/components/sections/hero-buque";
import { DevocionalSection } from "@/components/sections/devocional-section";
import { DevocionalBookSection } from "@/components/DevocionalBookSection";
import { GirassolGallery } from "@/components/sections/girassol-gallery";
import { ProposalFinale } from "@/components/sections/proposal-finale";
import { CHAPTER_IDS, type ChapterId } from "@/config/proposal";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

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
  }
}

export function ChapterExperience() {
  const reduceMotion = useReducedMotion();
  const [activeChapter, setActiveChapter] = useState<ChapterId | null>(null);

  useEffect(() => {
    const syncChapter = () => {
      const nextChapter = resolveChapterFromHash(window.location.hash);
      setActiveChapter(nextChapter);
      window.scrollTo({ top: 0, behavior: "instant" });
    };

    syncChapter();
    window.addEventListener("hashchange", syncChapter);
    return () => window.removeEventListener("hashchange", syncChapter);
  }, []);

  return (
    <>
      <a className="skip-link" href={`#${activeChapter ?? "buque"}`}>
        Pular para o conteúdo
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
