"use client";

import { ArrowDown, Music2 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { SITE_CONFIG } from "@/config/proposal";

function getSpotifyEmbedUrl(value: string | null): string | null {
  if (!value) return null;

  try {
    const url = new URL(value);
    return url.hostname === "open.spotify.com" && url.pathname.startsWith("/embed/")
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

export function HeroBuque() {
  const reduceMotion = useReducedMotion();
  const { hero } = SITE_CONFIG.sections;
  const spotifyUrl = getSpotifyEmbedUrl(SITE_CONFIG.spotifyEmbedUrl);

  return (
    <section id="buque" className="experience-section hero-section" aria-labelledby="hero-title">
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
          <a className="text-link hero-next" href="#devocional">
            Continue no seu tempo <ArrowDown size={15} strokeWidth={1.5} aria-hidden="true" />
          </a>
        </motion.div>

        <motion.div
          className="music-panel"
          initial={reduceMotion ? false : { opacity: 0, y: 18, filter: "blur(5px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.8, delay: reduceMotion ? 0 : 0.12, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="music-panel__heading">
            <span className="music-panel__icon"><Music2 size={17} strokeWidth={1.5} aria-hidden="true" /></span>
            <div>
              <p className="eyebrow">TRILHA SONORA</p>
              <p className="music-panel__caption">Dê o play antes de seguir</p>
            </div>
          </div>
          {spotifyUrl ? (
            <div className="spotify-frame">
              <iframe
                title="Player da trilha sonora no Spotify"
                src={spotifyUrl}
                width="100%"
                height="152"
                loading="lazy"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
          ) : (
            <div className="music-pending" role="status">
              <span className="music-pending__mark" aria-hidden="true" />
              <p>A trilha sonora será adicionada aqui.</p>
            </div>
          )}
          <span className="music-panel__footer">FEITO PARA SER OUVIDO SEM PRESSA</span>
        </motion.div>
      </div>
      <span className="section-index" aria-hidden="true">01 <span /> 04</span>
    </section>
  );
}
