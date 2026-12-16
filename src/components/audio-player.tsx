"use client";

import { useEffect, useRef, useState, type ChangeEvent, type CSSProperties } from "react";
import { Disc3, Loader2, Pause, Play } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ChapterMusic } from "@/config/proposal";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

let activeGlobalAudio: HTMLAudioElement | null = null;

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
 * Player de áudio local com trava global contra reprodução simultânea,
 * tentativa de autoplay respeitando políticas do navegador e estados de loading/erro.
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
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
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
    };

    const attemptPlay = async () => {
      if (cancelled || userPausedRef.current) return;
      try {
        if (activeGlobalAudio && activeGlobalAudio !== audio) {
          activeGlobalAudio.pause();
          activeGlobalAudio.currentTime = 0;
        }
        activeGlobalAudio = audio;
        await audio.play();
        if (!cancelled) {
          setIsPlaying(true);
          setIsLoading(false);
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
      setIsLoading(false);
      setHasError(false);
      setCurrentTime(0);
      applyStartAt();
    };

    const onCanPlay = () => {
      if (!cancelled) setIsLoading(false);
    };

    const onWaiting = () => {
      if (!cancelled) setIsLoading(true);
    };

    const onTimeUpdate = () => {
      if (!cancelled) setCurrentTime(audio.currentTime);
    };

    const onPlay = () => {
      if (!cancelled) {
        setIsLoading(false);
        setIsPlaying(true);
        setAutoplayBlocked(false);
        removeInteractionListeners();
      }
    };

    const onPause = () => {
      if (!cancelled) setIsPlaying(false);
    };

    const onError = () => {
      if (!cancelled) {
        setIsLoading(false);
        setIsPlaying(false);
        setHasError(true);
      }
    };

    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("canplay", onCanPlay);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("error", onError);

    window.addEventListener("pointerdown", handleFirstInteraction, { passive: true });
    window.addEventListener("keydown", handleFirstInteraction, { passive: true });

    void attemptPlay();

    return () => {
      cancelled = true;
      removeInteractionListeners();
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("canplay", onCanPlay);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("error", onError);
      audio.pause();
      audio.currentTime = 0;
      audio.removeAttribute("src");
      audio.load();
      if (activeGlobalAudio === audio) activeGlobalAudio = null;
      if (audioRef.current === audio) audioRef.current = null;
    };
  }, [encodedSrc, startAt]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio || hasError) return;

    if (audio.paused) {
      userPausedRef.current = false;
      if (activeGlobalAudio && activeGlobalAudio !== audio) {
        activeGlobalAudio.pause();
        activeGlobalAudio.currentTime = 0;
      }
      activeGlobalAudio = audio;
      setIsLoading(audio.readyState < 2);
      void audio.play().catch(() => {
        setIsLoading(false);
        setAutoplayBlocked(true);
      });
    } else {
      userPausedRef.current = true;
      audio.pause();
      if (activeGlobalAudio === audio) activeGlobalAudio = null;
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
      className={`music-panel ${isPlaying ? "music-panel--playing" : ""} ${compact ? "music-panel--compact" : ""} ${className}`.trim()}
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.55,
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

        <motion.button
          type="button"
          className="audio-toggle"
          onClick={togglePlay}
          disabled={hasError}
          whileTap={reduceMotion || hasError ? undefined : { scale: 0.94 }}
          transition={{ type: "spring", duration: 0.28, bounce: 0 }}
          aria-pressed={isPlaying}
          aria-label={
            hasError
              ? `Áudio indisponível: ${music.title}`
              : isPlaying
                ? `Pausar ${music.title}`
                : `Tocar ${music.title}`
          }
        >
          <AnimatePresence mode="wait" initial={false}>
            {isLoading && isPlaying ? (
              <motion.span
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12 }}
              >
                <Loader2 size={15} className="animate-spin" aria-hidden="true" />
              </motion.span>
            ) : isPlaying ? (
              <motion.span
                key="pause"
                initial={reduceMotion ? false : { opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.14, ease: EASE_OUT }}
              >
                <Pause size={15} strokeWidth={1.75} aria-hidden="true" />
              </motion.span>
            ) : (
              <motion.span
                key="play"
                initial={reduceMotion ? false : { opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.14, ease: EASE_OUT }}
              >
                <Play size={15} strokeWidth={1.75} className="audio-toggle__play-icon" aria-hidden="true" />
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>
      </div>

      <div className="audio-progress">
        <input
          type="range"
          min={0}
          max={duration || 100}
          step={0.1}
          value={duration > 0 ? currentTime : 0}
          onChange={handleSeek}
          disabled={duration <= 0 || hasError}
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
        <span className="music-panel__footer inline-flex items-center gap-2">
          {autoplayBlocked && !hasError && (
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-[#9671F6]"
            />
          )}
          {hasError
            ? "ÁUDIO INDISPONÍVEL NO MOMENTO"
            : autoplayBlocked
              ? "TOQUE NA TELA PARA OUVIR"
              : isPlaying
                ? "TOCANDO AGORA"
                : "TRILHA SONORA DO MOMENTO"}
        </span>
      )}
    </motion.div>
  );
}
