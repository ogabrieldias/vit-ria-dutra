"use client";

import Image from "next/image";
import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { AudioPlayer } from "@/components/audio-player";
import { SITE_CONFIG, type ProposalPhoto } from "@/config/proposal";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

export function GirassolGallery() {
  const reduceMotion = useReducedMotion();
  const [selectedPhoto, setSelectedPhoto] = useState<number | null>(null);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  const { gallery } = SITE_CONFIG.sections;
  const photos: readonly ProposalPhoto[] = SITE_CONFIG.photos;

  return (
    <section id="girassol" className="experience-section gallery-section" aria-labelledby="gallery-title">
      <div className="section-inner gallery-inner">
        <motion.header
          className="gallery-heading"
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE_OUT }}
        >
          <p className="eyebrow">{gallery.chapter}</p>
          <h2 id="gallery-title" className="display-title gallery-title">{gallery.title}</h2>
          <p className="body-copy gallery-description">{gallery.description}</p>
          <AudioPlayer music={gallery.music} compact delay={0.16} className="gallery-music" />
          <p className="mt-4 font-mono text-[0.6rem] uppercase tracking-[0.14em] text-[#BCA6FF]/85">
            Toque em uma fotografia para destacar
          </p>
        </motion.header>

        <div className="photo-gallery" aria-label="Galeria de fotografias">
          {photos.map((photo, index) => {
            const isSelected = selectedPhoto === index;
            const restingRotate = index === 1 ? 1.1 : index === 2 ? -0.8 : 0;

            return (
              <motion.button
                key={photo.src || `${photo.caption}-${index}`}
                type="button"
                className={`gallery-card gallery-card--${index + 1}`}
                aria-pressed={isSelected}
                aria-label={photo.date ? `${photo.caption}, ${photo.date}` : photo.caption}
                onClick={() => setSelectedPhoto(isSelected ? null : index)}
                initial={reduceMotion ? false : { opacity: 0, y: 14, rotate: restingRotate }}
                animate={
                  reduceMotion
                    ? { opacity: 1 }
                    : isSelected
                      ? { opacity: 1, y: -7, scale: 1.015, rotate: index === 0 ? -0.7 : 0.7 }
                      : { opacity: 1, y: 0, scale: 1, rotate: restingRotate }
                }
                whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                whileHover={reduceMotion || isSelected ? undefined : { y: -4 }}
                transition={{
                  opacity: { duration: 0.5, delay: index * 0.08, ease: EASE_OUT },
                  type: "spring",
                  stiffness: 320,
                  damping: 28,
                  mass: 0.8,
                }}
              >
                <span className="photo-frame">
                  {failedImages[index] ? (
                    <span className="photo-pending">
                      <span className="photo-pending__sun" aria-hidden="true" />
                      <span className="photo-pending__label">Memória preservada</span>
                    </span>
                  ) : (
                    <Image
                      src={photo.src}
                      alt={photo.alt}
                      fill
                      sizes="(max-width: 700px) 90vw, (max-width: 1100px) 45vw, 34vw"
                      unoptimized
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [index]: true }))
                      }
                      className="photo-image"
                      style={photo.objectPosition ? { objectPosition: photo.objectPosition } : undefined}
                    />
                  )}
                  <span className="photo-frame__number">0{index + 1}</span>
                </span>
                <span className="photo-caption">
                  <span>{photo.caption}</span>
                  {photo.date ? <time>{photo.date}</time> : null}
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>
      <span className="section-index" aria-hidden="true">04 <span /> 05</span>
    </section>
  );
}
