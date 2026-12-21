"use client";

import { motion, useReducedMotion } from "motion/react";
import { AudioPlayer } from "@/components/audio-player";
import { ThreeStrandCord } from "@/components/three-strand-cord";
import { SITE_CONFIG } from "@/config/proposal";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const sectionVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.12, delayChildren: 0.04 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: EASE_OUT },
  },
};

export function DevocionalSection() {
  const reduceMotion = useReducedMotion();
  const { devotional } = SITE_CONFIG.sections;
  const verseStanzas = SITE_CONFIG.verse.text.split(/\n\s*\n/);

  /** Cada estrofe aparece quando chega à tela, para uma leitura sem pressa. */
  const stanzaMotion = (index: number) => ({
    initial: reduceMotion ? (false as const) : { opacity: 0, y: 14 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "-12% 0px" },
    transition: { duration: 0.9, delay: index === 0 ? 0.25 : 0, ease: EASE_OUT },
  });

  return (
    <section id="versiculo" className="experience-section devotional-section" aria-labelledby="devotional-title">
      {/* luz suave atrás do versículo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[6%] mx-auto h-[72%] max-w-3xl"
        style={{
          background:
            "radial-gradient(ellipse at 50% 40%, color-mix(in srgb, var(--orchid) 15%, transparent), transparent 64%)",
        }}
      />
      <div className="grain-overlay" aria-hidden="true" />

      <div className="section-inner devotional-inner relative z-10">
        <div className="devotional-rule" aria-hidden="true" />
        <motion.div
          className="devotional-copy"
          variants={sectionVariants}
          initial={reduceMotion ? false : "hidden"}
          animate="visible"
        >
          <motion.div variants={itemVariants} className="flex flex-col items-center">
            <span
              aria-hidden="true"
              className="mb-6 block h-14 w-px bg-gradient-to-b from-transparent to-lavender/55"
            />
            <p className="eyebrow uppercase tracking-[0.2em]">{devotional.chapter}</p>
          </motion.div>

          <motion.blockquote className="m-0 mt-9" variants={itemVariants}>
            <p className="font-serif text-[1.08rem] text-lavender/85">Uma palavra do pote para guardar</p>

            <div className="mt-8 space-y-8 sm:space-y-9">
              {verseStanzas.map((stanza, index) => {
                const isLast = index === verseStanzas.length - 1;
                const lines = stanza.split("\n");
                const lead = (isLast ? lines.slice(0, -1) : lines).join("\n");
                const closing = isLast ? lines[lines.length - 1] : null;

                return (
                  <motion.p
                    key={index}
                    className="mx-auto max-w-[28ch] font-serif text-[clamp(1.5rem,2.9vw,2.2rem)] leading-[1.4] tracking-[-0.012em] text-mist/95 text-balance whitespace-pre-line sm:max-w-[34ch]"
                    {...stanzaMotion(index)}
                  >
                    {index === 0 ? `“${lead}` : lead}
                    {closing !== null && (
                      <>
                        {lead ? "\n" : null}
                        <span className="text-lavender">{closing}</span>
                        {"”"}
                      </>
                    )}
                  </motion.p>
                );
              })}
            </div>

            <cite className="mt-10 inline-flex items-center gap-3 font-mono text-[0.74rem] not-italic uppercase tracking-[0.22em] text-lavender">
              <span aria-hidden="true" className="h-px w-8 bg-orchid/60" />
              {SITE_CONFIG.verse.reference}
              <span aria-hidden="true" className="h-px w-8 bg-orchid/60" />
            </cite>
          </motion.blockquote>

          <motion.div variants={itemVariants} className="mt-12">
            <ThreeStrandCord className="mx-auto w-56" />
            <h2
              id="devotional-title"
              className="display-title mt-6 text-[clamp(1.7rem,3.4vw,2.4rem)] leading-[1.08]"
            >
              {devotional.title}
            </h2>
            <p className="body-copy mx-auto mt-4 max-w-[30rem] text-center text-[0.98rem]">
              {devotional.description}
            </p>
          </motion.div>

          <AudioPlayer music={devotional.music} compact delay={0.28} className="devotional-music mt-10" />
        </motion.div>
      </div>
      <span className="section-index" aria-hidden="true">02 <span /> 05</span>
    </section>
  );
}
