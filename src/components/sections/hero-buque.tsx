"use client";

import { motion, useReducedMotion } from "motion/react";
import { SpotifyPlayer } from "@/components/spotify-player";
import { SITE_CONFIG } from "@/config/proposal";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

export function HeroBuque() {
  const reduceMotion = useReducedMotion();
  const { hero } = SITE_CONFIG.sections;

  return (
    <section id="buque" className="experience-section hero-section" aria-labelledby="hero-title">
      <div className="section-inner hero-layout">
        <motion.div
          className="hero-copy"
          initial={reduceMotion ? false : { opacity: 0, y: 16, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.7, ease: EASE_OUT }}
        >
          <p className="eyebrow">{hero.chapter}</p>
          <p className="hero-overline">{SITE_CONFIG.coupleNames}</p>
          <h1 id="hero-title" className="display-title hero-title">{hero.title}</h1>
          <p className="body-copy hero-description">{hero.description}</p>
        </motion.div>

        <SpotifyPlayer music={hero.music} delay={0.14} />
      </div>
      <span className="section-index" aria-hidden="true">01 <span /> 04</span>
    </section>
  );
}
