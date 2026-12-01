"use client";

import { Music2 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { PresentMusic } from "@/config/proposal";

function getSpotifyEmbedUrl(value: string | null): string | null {
  if (!value) return null;

  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.hostname !== "open.spotify.com") return null;

    const segments = url.pathname.split("/").filter(Boolean);
    const trackIndex = segments.indexOf("track");
    const trackId = segments[trackIndex + 1];
    if (trackIndex < 0 || !trackId || !/^[A-Za-z0-9]+$/.test(trackId)) return null;

    return `https://open.spotify.com/embed/track/${trackId}`;
  } catch {
    return null;
  }
}

export function MusicPlayer({ track }: { track: PresentMusic }) {
  const reduceMotion = useReducedMotion();
  const spotifyUrl = getSpotifyEmbedUrl(track.spotifyUrl);
  const caption = track.title
    ? [track.title, track.artist].filter(Boolean).join(" · ")
    : `Música exclusiva: ${track.label}`;

  return (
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
          <p className="music-panel__caption">{caption}</p>
        </div>
      </div>
      {spotifyUrl ? (
        <div className="spotify-frame">
          <iframe
            title={`Player do Spotify: ${caption}`}
            src={spotifyUrl}
            width="100%"
            height="152"
            loading="lazy"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      ) : (
        <div className="music-pending" role="status" aria-live="polite">
          <span className="music-pending__mark" aria-hidden="true" />
          <p>{track.spotifyUrl ? "O link do Spotify informado não é válido." : "A música deste presente ainda será configurada."}</p>
        </div>
      )}
      <span className="music-panel__footer">FEITO PARA SER OUVIDO SEM PRESSA</span>
    </motion.div>
  );
}
