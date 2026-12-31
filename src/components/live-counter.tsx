"use client";

import { useEffect, useState } from "react";
import { SITE_CONFIG } from "@/config/proposal";

type ElapsedTime = { days: number; hours: number; minutes: number; seconds: number };

function getElapsedTime(startTimestamp: number, nowTimestamp: number): ElapsedTime {
  const totalSeconds = Math.max(0, Math.floor((nowTimestamp - startTimestamp) / 1000));
  return {
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3_600),
    minutes: Math.floor((totalSeconds % 3_600) / 60),
    seconds: totalSeconds % 60,
  };
}

const units = [
  { key: "days", label: "dias" },
  { key: "hours", label: "horas" },
  { key: "minutes", label: "minutos" },
  { key: "seconds", label: "segundos" },
] as const;

export function LiveCounter() {
  const startTimestamp = SITE_CONFIG.startDate ? Date.parse(SITE_CONFIG.startDate) : Number.NaN;
  const isValidStart = Number.isFinite(startTimestamp);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    if (!isValidStart) return;

    const initialTimeoutId = window.setTimeout(() => setNow(Date.now()), 0);
    const intervalId = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => {
      window.clearTimeout(initialTimeoutId);
      window.clearInterval(intervalId);
    };
  }, [isValidStart]);

  const elapsed = isValidStart && now !== null ? getElapsedTime(startTimestamp, now) : null;

  return (
    <div className="live-counter" role="group" aria-labelledby="counter-label">
      <p className="eyebrow" id="counter-label">Tempo compartilhado</p>
      <dl className="counter-units" aria-live="off">
        {units.map(({ key, label }) => (
          <div className="counter-unit" key={key}>
            <dt>{label}</dt>
            <dd>{elapsed ? String(elapsed[key]).padStart(key === "days" ? 1 : 2, "0") : "—"}</dd>
          </div>
        ))}
      </dl>
      <p className="counter-caption">Desde 07 de maio de 2026, às 21h40</p>
      {!isValidStart && <p className="counter-pending">A data inicial será configurada aqui.</p>}
    </div>
  );
}
