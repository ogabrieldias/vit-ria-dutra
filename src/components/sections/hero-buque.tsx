"use client";

import { motion, useReducedMotion } from "motion/react";
import { AudioPlayer } from "@/components/audio-player";
import { BouquetIllustration } from "@/components/bouquet-illustration";
import { SITE_CONFIG } from "@/config/proposal";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

export function HeroBuque() {
  const reduceMotion = useReducedMotion();
  const { hero } = SITE_CONFIG.sections;

  /** Revelação em cascata do texto, sincronizada com o desenho do buquê. */
  const rise = (delay: number) => ({
    initial: reduceMotion ? (false as const) : { opacity: 0, y: 14, filter: "blur(4px)" },
    animate: { opacity: 1, y: 0, filter: "blur(0px)" },
    transition: { duration: 0.8, delay: reduceMotion ? 0 : delay, ease: EASE_OUT },
  });

  return (
    <section id="buque" className="experience-section hero-section" aria-labelledby="hero-title">
      <div className="grain-overlay" aria-hidden="true" />

      <div className="section-inner relative z-10 grid items-center gap-9 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)] lg:gap-14">
        <div className="order-2 flex flex-col items-start lg:order-1">
          <motion.p className="eyebrow uppercase tracking-[0.2em]" {...rise(0.1)}>
            {hero.chapter}
          </motion.p>

          <motion.p
            className="mt-6 flex items-center gap-3 font-serif text-[1.15rem] text-lavender"
            {...rise(0.25)}
          >
            <span aria-hidden="true" className="h-px w-9 bg-gradient-to-r from-lavender/10 to-lavender/70" />
            {SITE_CONFIG.coupleNames}
          </motion.p>

          <motion.h1
            id="hero-title"
            className="display-title mt-4 max-w-[11ch] text-[clamp(3.1rem,7.4vw,6.1rem)]"
            {...rise(0.4)}
          >
            {hero.title}
          </motion.h1>

          <motion.p className="body-copy mt-6 max-w-[27rem]" {...rise(0.6)}>
            {hero.description}
          </motion.p>

          <div className="mt-8 w-full max-w-[27rem]">
            <AudioPlayer music={hero.music} delay={reduceMotion ? 0 : 1.1} />
          </div>
        </div>

        <div className="relative order-1 mx-auto w-full max-w-[250px] sm:max-w-[330px] lg:order-2 lg:max-w-[440px]" aria-hidden="true">
          <BouquetIllustration />
        </div>
      </div>

      <span className="section-index" aria-hidden="true">01 <span /> 05</span>
    </section>
  );
}
