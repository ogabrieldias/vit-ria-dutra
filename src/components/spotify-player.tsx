"use client";

import { useEffect, useRef } from "react";
import { Music2 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { ChapterMusic } from "@/config/proposal";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

type SpotifyPlaybackEvent = {
  data?: {
    isPaused?: boolean;
  };
};

type SpotifyEmbedController = {
  play: () => void;
  destroy?: () => void;
  addListener: (
    event: string,
    callback: (event: SpotifyPlaybackEvent) => void,
  ) => void;
};

type SpotifyIFrameAPI = {
  createController: (
    element: HTMLElement,
    options: {
      uri: string;
      width?: string | number;
      height?: string | number;
      theme?: "dark" | "light";
    },
    callback: (controller: SpotifyEmbedController) => void,
  ) => void;
};

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: SpotifyIFrameAPI) => void;
    __spotifyIFrameAPI?: SpotifyIFrameAPI;
  }
}

let apiPromise: Promise<SpotifyIFrameAPI> | null = null;

function loadSpotifyIFrameAPI(): Promise<SpotifyIFrameAPI> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Spotify IFrame API requires a browser"));
  }

  if (window.__spotifyIFrameAPI) {
    return Promise.resolve(window.__spotifyIFrameAPI);
  }

  if (apiPromise) {
    return apiPromise;
  }

  apiPromise = new Promise<SpotifyIFrameAPI>((resolve) => {
    const previousReady = window.onSpotifyIframeApiReady;
    window.onSpotifyIframeApiReady = (api) => {
      window.__spotifyIFrameAPI = api;
      previousReady?.(api);
      resolve(api);
    };

    if (!document.querySelector('script[src="https://open.spotify.com/embed/iframe-api/v1"]')) {
      const script = document.createElement("script");
      script.src = "https://open.spotify.com/embed/iframe-api/v1";
      script.async = true;
      document.body.appendChild(script);
    }
  });

  return apiPromise;
}

function getSpotifyTrackUri(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.hostname !== "open.spotify.com") return null;
    const match = url.pathname.match(/\/track\/([a-zA-Z0-9]+)/);
    return match ? `spotify:track:${match[1]}` : null;
  } catch {
    return null;
  }
}

type SpotifyPlayerProps = {
  music: ChapterMusic;
  delay?: number;
  compact?: boolean;
  className?: string;
};

/**
 * Shared Spotify embed card displayed inside each chapter.
 * Attempts automatic playback via the Spotify IFrame API on ready
 * and on the first user interaction if browser autoplay is blocked.
 */
export function SpotifyPlayer({
  music,
  delay = 0.12,
  compact = false,
  className = "",
}: SpotifyPlayerProps) {
  const reduceMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const trackUri = getSpotifyTrackUri(music.embedUrl);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !trackUri) return;

    let cancelled = false;
    let controllerInstance: SpotifyEmbedController | null = null;
    let hasStarted = false;

    const handleFirstInteraction = () => {
      if (!hasStarted && controllerInstance) {
        controllerInstance.play();
      }
    };

    window.addEventListener("pointerdown", handleFirstInteraction, { passive: true });
    window.addEventListener("keydown", handleFirstInteraction, { passive: true });

    loadSpotifyIFrameAPI()
      .then((api) => {
        if (cancelled || !containerRef.current) return;
        containerRef.current.innerHTML = "";
        const mountNode = document.createElement("div");
        containerRef.current.appendChild(mountNode);

        api.createController(
          mountNode,
          {
            uri: trackUri,
            width: "100%",
            height: compact ? 80 : 152,
            theme: "dark",
          },
          (controller) => {
            if (cancelled) {
              controller.destroy?.();
              return;
            }
            controllerInstance = controller;

            controller.addListener("ready", () => {
              if (!cancelled) {
                controller.play();
              }
            });

            controller.addListener("playback_update", (event) => {
              if (event.data && event.data.isPaused === false) {
                hasStarted = true;
                window.removeEventListener("pointerdown", handleFirstInteraction);
                window.removeEventListener("keydown", handleFirstInteraction);
              }
            });
          },
        );
      })
      .catch(() => {
        // Ignore if blocked by client environment
      });

    return () => {
      cancelled = true;
      window.removeEventListener("pointerdown", handleFirstInteraction);
      window.removeEventListener("keydown", handleFirstInteraction);
      controllerInstance?.destroy?.();
      if (container) {
        container.innerHTML = "";
      }
    };
  }, [trackUri, compact]);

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
      <div className="music-panel__heading">
        <span className="music-panel__icon" aria-hidden="true">
          <Music2 size={16} strokeWidth={1.5} />
        </span>
        <div className="music-panel__meta">
          <p className="eyebrow">TRILHA DO CAPÍTULO</p>
          <p className="music-panel__caption">
            {music.title} <span className="music-panel__artist">• {music.artist}</span>
          </p>
        </div>
      </div>

      {trackUri ? (
        <div
          ref={containerRef}
          className={`spotify-frame ${compact ? "spotify-frame--compact" : ""}`}
          aria-label={`Player no Spotify: ${music.title} por ${music.artist}`}
        />
      ) : (
        <div className="music-pending" role="status">
          <span className="music-pending__mark" aria-hidden="true" />
          <p>Trilha sonora indisponível no momento.</p>
        </div>
      )}

      {!compact && (
        <span className="music-panel__footer">TRILHA SONORA AUTOMÁTICA</span>
      )}
    </motion.div>
  );
}
