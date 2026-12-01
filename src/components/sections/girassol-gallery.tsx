"use client";

import Image from "next/image";
import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { MusicPlayer } from "@/components/music-player";
import { PRESENT_MUSIC, SITE_CONFIG } from "@/config/proposal";

export function GirassolGallery() {
  const reduceMotion = useReducedMotion();
  const [selectedPhoto, setSelectedPhoto] = useState<number | null>(null);
  const { gallery } = SITE_CONFIG.sections;

  return (
    <section id="girassol" className="experience-section gallery-section" aria-labelledby="gallery-title">
      <div className="section-inner gallery-inner">
        <header className="gallery-heading">
          <p className="eyebrow">{gallery.chapter}</p>
          <h2 id="gallery-title" className="display-title gallery-title">{gallery.title}</h2>
          <p className="body-copy gallery-description">{gallery.description}</p>
        </header>

        <div className="photo-gallery" aria-label="Galeria de fotografias">
          {SITE_CONFIG.photos.map((photo, index) => (
            <motion.button
              key={`${photo.caption}-${index}`}
              type="button"
              className={`gallery-card gallery-card--${index + 1}`}
              aria-pressed={selectedPhoto === index}
              aria-label={photo.caption}
              onClick={() => setSelectedPhoto(selectedPhoto === index ? null : index)}
              animate={!reduceMotion && selectedPhoto === index ? { y: -7, rotate: index === 0 ? -0.7 : 0.7 } : { y: 0, rotate: 0 }}
              whileTap={reduceMotion ? undefined : { scale: 0.97 }}
              whileHover={reduceMotion || selectedPhoto === index ? undefined : { y: -4 }}
              transition={{ type: "spring", stiffness: 300, damping: 30, mass: 0.8 }}
            >
              <span className="photo-frame">
                {photo.src.trim() ? (
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    sizes="(max-width: 700px) 90vw, (max-width: 1100px) 45vw, 34vw"
                    unoptimized
                    className="photo-image"
                  />
                ) : (
                  <span className="photo-pending" role="img" aria-label={photo.alt}>
                    <span className="photo-pending__sun" aria-hidden="true" />
                    <span className="photo-pending__label">Fotografia pendente</span>
                  </span>
                )}
                <span className="photo-frame__number">0{index + 1}</span>
              </span>
              <span className="photo-caption">
                <span>{photo.caption}</span>
              </span>
            </motion.button>
          ))}
        </div>
        <div className="chapter-music-slot"><MusicPlayer track={PRESENT_MUSIC.girassol} /></div>
      </div>
      <span className="section-index" aria-hidden="true">03 <span /> 04</span>
    </section>
  );
}
