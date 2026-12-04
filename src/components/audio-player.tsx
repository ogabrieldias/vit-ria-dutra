"use client";

import { useEffect, useRef, useState, type ChangeEvent, type CSSProperties } from "react";
import { Disc3, Pause, Play } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { ChapterMusic } from "@/config/proposal";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

type AudioPlayerProps = {
  music: ChapterMusic;
  delay?: number;
  compact?: boolean;
  className?: string;
};

/**
 * Local HTML5 audio player styled to match the chapter music panel.
 * Attempts immediate autoplay on mount and falls back to the first
 * user interaction if the browser blocks unmuted autoplay.
 */
export function AudioPlayer({
  music,
  delay = 0.12,
  compact = false,
  className = "",
}: AudioPlayerProps) {
  const reduceMotion = useReducedMotion();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const userPausedRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const encodedSrc = music.src ? encodeURI(music.src) : "";
  const startAt = music.startAt ?? 0;

  useEffect(() => {
    if (!encodedSrc) return;

    let cancelled = false;
    let didApplyStartAt = false;
    userPausedRef.current = false;

    const audio = new Audio(encodedSrc);
    audio.preload = "auto";
    audio.loop = true;
    audioRef.current = audio;

    const applyStartAt = () => {
      if (didApplyStartAt || startAt <= 0) return;
      if (Number.isFinite(audio.duration) && startAt < audio.duration) {
        audio.currentTime = startAt;
        setCurrentTime(startAt);
        didApplyStartAt = true;
      }
    };

    const removeInteractionListeners = () => {
      window.removeEventListener("pointerdown", handleFirstInteraction);
      window.removeEventListener("keydown", handleFirstInteraction);
      window.removeEventListener("touchstart", handleFirstInteraction);
    };

    const attemptPlay = async () => {
      if (cancelled || userPausedRef.current) return;
      try {
        await audio.play();
        if (!cancelled) {
          setIsPlaying(true);
          setAutoplayBlocked(false);
          removeInteractionListeners();
        }
      } catch {
        if (!cancelled) {
          setIsPlaying(false);
          setAutoplayBlocked(true);
        }
      }
    };

    function handleFirstInteraction() {
      if (cancelled || userPausedRef.current) {
        removeInteractionListeners();
        return;
      }
      void attemptPlay();
    }

    const onLoadedMetadata = () => {
      if (cancelled) return;
      if (Number.isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
      setCurrentTime(0);
      applyStartAt();
    };

    const onTimeUpdate = () => {
      if (!cancelled) {
        setCurrentTime(audio.currentTime);
      }
    };

    const onPlay = () => {
      if (!cancelled) {
        setIsPlaying(true);
        setAutoplayBlocked(false);
        removeInteractionListeners();
      }
    };

    const onPause = () => {
      if (!cancelled) {
        setIsPlaying(false);
      }
    };

    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);

    window.addEventListener("pointerdown", handleFirstInteraction, { passive: true });
    window.addEventListener("keydown", handleFirstInteraction, { passive: true });
    window.addEventListener("touchstart", handleFirstInteraction, { passive: true });

    void attemptPlay();

    return () => {
      cancelled = true;
      removeInteractionListeners();
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.pause();
      audio.currentTime = 0;
      audio.removeAttribute("src");
      audio.load();
      if (audioRef.current === audio) {
        audioRef.current = null;
      }
    };
  }, [encodedSrc, startAt]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      userPausedRef.current = false;
      void audio.play().catch(() => {
        setAutoplayBlocked(true);
      });
    } else {
      userPausedRef.current = true;
      audio.pause();
    }
  };

  const handleSeek = (event: ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    const nextTime = Number(event.target.value);
    if (Number.isFinite(nextTime)) {
      audio.currentTime = nextTime;
      setCurrentTime(nextTime);
    }
  };

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <motion.div
      className={`music-panel ${compact ? "music-panel--compact" : ""} ${className}`.trim()}
      initial={reduceMotion ? false : { opacity: 0, y: 14, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{
        duration: 0.65,
        delay: reduceMotion ? 0 : delay,
        ease: EASE_OUT,
      }}
    >
      <div className="audio-header">
        <div className="music-panel__heading">
          <span
            className={`music-panel__icon ${isPlaying && !reduceMotion ? "audio-disc--spinning" : ""}`}
            aria-hidden="true"
          >
            <Disc3 size={compact ? 16 : 18} strokeWidth={1.5} />
          </span>
          <div className="music-panel__meta">
            <p className="eyebrow">TRILHA DO CAPÍTULO</p>
            <p className="music-panel__caption">
              {music.title} <span className="music-panel__artist">• {music.artist}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          className="audio-toggle"
          onClick={togglePlay}
          aria-pressed={isPlaying}
          aria-label={isPlaying ? `Pausar ${music.title}` : `Tocar ${music.title}`}
        >
          {isPlaying ? (
            <Pause size={15} strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Play size={15} strokeWidth={1.75} className="audio-toggle__play-icon" aria-hidden="true" />
          )}
        </button>
      </div>

      <div className="audio-progress">
        <input
          type="range"
          min={0}
          max={duration || 100}
          step={0.1}
          value={duration > 0 ? currentTime : 0}
          onChange={handleSeek}
          disabled={duration <= 0}
          aria-label={`Progresso de ${music.title}`}
          className="audio-scrubber"
          style={{ "--progress": `${progressPercent}%` } as CSSProperties}
        />
        <div className="audio-times">
          <time>{formatTime(currentTime)}</time>
          <time>{duration > 0 ? formatTime(duration) : "--:--"}</time>
        </div>
      </div>

      {!compact && (
        <span className="music-panel__footer">
          {autoplayBlocked
            ? "TOQUE NA TELA PARA OUVIR"
            : isPlaying
              ? "TOCANDO AGORA"
              : "TRILHA SONORA DO MOMENTO"}
        </span>
      )}
    </motion.div>
  );
}
