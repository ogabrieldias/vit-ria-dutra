"use client";

import { ArrowDown } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { MusicPlayer } from "@/components/music-player";
import { PRESENT_MUSIC, SITE_CONFIG } from "@/config/proposal";

export function HeroBuque() {
  const reduceMotion = useReducedMotion();
  const { hero } = SITE_CONFIG.sections;

  return (
    <section id="story-buque" className="experience-section hero-section" aria-labelledby="hero-title">
      <div className="section-inner hero-layout">
        <motion.div
          className="hero-copy"
          initial={reduceMotion ? false : { opacity: 0, y: 18, filter: "blur(5px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="eyebrow">{hero.chapter}</p>
          <p className="hero-overline">Uma pequena pausa, só nossa</p>
          <h1 id="hero-title" className="display-title hero-title">{hero.title}</h1>
          <p className="body-copy hero-description">{hero.description}</p>
          <a className="text-link hero-next" href="#story-devocional">
            Continue no seu tempo <ArrowDown size={15} strokeWidth={1.5} aria-hidden="true" />
          </a>
        </motion.div>
        <MusicPlayer track={PRESENT_MUSIC.buque} />
      </div>
      <span className="section-index" aria-hidden="true">01 <span /> 04</span>
    </section>
  );
}
