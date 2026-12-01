"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { DevocionalSection } from "@/components/sections/devocional-section";
import { GirassolGallery } from "@/components/sections/girassol-gallery";
import { HeroBuque } from "@/components/sections/hero-buque";
import { ProposalFinale } from "@/components/sections/proposal-finale";
import { PRESENT_MUSIC, type PresentId } from "@/config/proposal";

function subscribeToHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function getPresentIdFromHash(): PresentId | null {
  const candidate = window.location.hash.slice(1);
  return Object.hasOwn(PRESENT_MUSIC, candidate) ? (candidate as PresentId) : null;
}

export function HashMusicExperience({ children }: { children: ReactNode }) {
  const presentId = useSyncExternalStore(subscribeToHash, getPresentIdFromHash, () => null);
  useEffect(() => {
    if (presentId) window.scrollTo(0, 0);
  }, [presentId]);

  if (!presentId) return children;

  const chapter = {
    buque: <HeroBuque />,
    devocional: <DevocionalSection />,
    girassol: <GirassolGallery />,
    alianca: <ProposalFinale />,
  } satisfies Record<PresentId, ReactNode>;

  return <main className="experience-main">{chapter[presentId]}</main>;
}
