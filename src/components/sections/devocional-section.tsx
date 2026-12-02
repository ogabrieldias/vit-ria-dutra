"use client";

import { motion, useReducedMotion } from "motion/react";
import { SpotifyPlayer } from "@/components/spotify-player";
import { SITE_CONFIG } from "@/config/proposal";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const sectionVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.04 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: EASE_OUT },
  },
};

export function DevocionalSection() {
  const reduceMotion = useReducedMotion();
  const { devotional } = SITE_CONFIG.sections;

  return (
    <section id="devocional" className="experience-section devotional-section" aria-labelledby="devotional-title">
      <div className="section-inner devotional-inner">
        <div className="devotional-rule" aria-hidden="true" />
        <motion.div
          className="devotional-copy"
          variants={sectionVariants}
          initial={reduceMotion ? false : "hidden"}
          animate="visible"
        >
          <motion.p className="eyebrow" variants={itemVariants}>{devotional.chapter}</motion.p>
          <motion.blockquote className="verse-block" variants={itemVariants}>
            <p className="devotional-kicker">Uma palavra para guardar</p>
            <p className="verse-text">“{SITE_CONFIG.verse.text}”</p>
            <cite className="verse-reference">{SITE_CONFIG.verse.reference}</cite>
          </motion.blockquote>
          <motion.div className="devotional-reflection-block" variants={itemVariants}>
            <div className="devotional-divider" aria-hidden="true"><span /></div>
            <h2 id="devotional-title" className="display-title devotional-title">{devotional.title}</h2>
            <p className="body-copy devotional-reflection">{devotional.description}</p>
          </motion.div>
          <SpotifyPlayer music={devotional.music} compact delay={0.28} className="devotional-music" />
        </motion.div>
      </div>
      <span className="section-index" aria-hidden="true">02 <span /> 04</span>
    </section>
  );
}
