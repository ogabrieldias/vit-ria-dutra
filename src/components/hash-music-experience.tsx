"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { MusicPlayer } from "@/components/music-player";
import { PRESENT_MUSIC, SITE_CONFIG, type PresentId } from "@/config/proposal";

function subscribeToHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function getPresentIdFromHash(): PresentId | null {
  const candidate = window.location.hash.slice(1);
  return Object.hasOwn(PRESENT_MUSIC, candidate) ? (candidate as PresentId) : null;
}

export function HashMusicExperience({ children }: { children: ReactNode }) {
  const presentId = useSyncExternalStore(subscribeToHash, getPresentIdFromHash, () => null);
  const reduceMotion = useReducedMotion();
  const track = presentId ? PRESENT_MUSIC[presentId] : null;

  useEffect(() => {
    if (presentId) {
      window.scrollTo(0, 0);
      return;
    }

    const targetId = window.location.hash.slice(1);
    if (targetId.startsWith("story-")) {
      document.getElementById(targetId)?.scrollIntoView({ block: "start" });
    }
  }, [presentId]);

  if (!presentId || !track) return children;

  const title = track.title ?? "Uma música para este presente";
  const description = track.artist
    ? `Uma canção de ${track.artist}, escolhida com amor para este momento.`
    : SITE_CONFIG.shareDescription;

  return (
    <main className="experience-main">
      <section className="experience-section hero-section" aria-labelledby="music-experience-title">
        <div className="section-inner hero-layout">
          <motion.div
            className="hero-copy"
            initial={reduceMotion ? false : { opacity: 0, y: 18, filter: "blur(5px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="eyebrow">PRESENTE MUSICAL • {track.label.toLocaleUpperCase("pt-BR")}</p>
            <p className="hero-overline">{SITE_CONFIG.coupleNames}</p>
            <h1 id="music-experience-title" className="display-title hero-title">{title}</h1>
            <p className="body-copy hero-description">{description}</p>
          </motion.div>
          <MusicPlayer key={presentId} track={track} />
        </div>
      </section>
    </main>
  );
}
