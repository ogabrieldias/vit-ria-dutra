"use client";

import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Heart } from "lucide-react";
import { LiveCounter } from "@/components/live-counter";
import { GoldParticles } from "@/components/gold-particles";
import { SITE_CONFIG } from "@/config/proposal";

type Acceptance = { timestamp: Date; dateLabel: string; timeLabel: string };
type Point = { x: number; y: number };

const noReplies = ["Não", "Tem certeza?", "Pense com carinho", "Tudo bem dizer não"];

function formatAcceptance(date: Date): Acceptance {
  return {
    timestamp: date,
    dateLabel: new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }).format(date),
    timeLabel: new Intl.DateTimeFormat("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).format(date),
  };
}

export function ProposalFinale() {
  const reduceMotion = useReducedMotion();
  const { proposal } = SITE_CONFIG.sections;
  const noZoneRef = useRef<HTMLDivElement>(null);
  const noButtonRef = useRef<HTMLButtonElement>(null);
  const [attempts, setAttempts] = useState(0);
  const [noPosition, setNoPosition] = useState<Point | null>(null);
  const [accepted, setAccepted] = useState<Acceptance | null>(null);
  const [declined, setDeclined] = useState(false);

  const moveNoButton = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || !noZoneRef.current || !noButtonRef.current || accepted || declined) return;
    const zone = noZoneRef.current.getBoundingClientRect();
    const button = noButtonRef.current.getBoundingClientRect();
    const pointerX = event.clientX - zone.left;
    const pointerY = event.clientY - zone.top;
    const centerX = button.left - zone.left + button.width / 2;
    const centerY = button.top - zone.top + button.height / 2;
    if (Math.hypot(pointerX - centerX, pointerY - centerY) > 72) return;

    const margin = 5;
    const maxX = Math.max(margin, zone.width - button.width - margin);
    const maxY = Math.max(margin, zone.height - button.height - margin);
    const nextAttempt = attempts + 1;
    const positions = [
      { x: margin, y: margin },
      { x: maxX, y: margin },
      { x: margin, y: maxY },
      { x: maxX, y: maxY },
    ];
    setAttempts(nextAttempt);
    setNoPosition(positions[(nextAttempt - 1) % positions.length]);
  };

  const confirm = () => setAccepted(formatAcceptance(new Date()));

  return (
    <section id="alianca" className="experience-section proposal-section" aria-labelledby="proposal-heading">
      <div className="section-inner proposal-inner">
        <LiveCounter />

        <div className="proposal-divider" aria-hidden="true"><span /></div>
        <AnimatePresence mode="wait" initial={false}>
          {accepted ? (
            <motion.article
              key="accepted"
              className="confirmation-card"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              aria-live="polite"
              aria-labelledby="confirmation-title"
            >
              <GoldParticles active />
              <span className="confirmation-mark" aria-hidden="true"><Heart size={18} strokeWidth={1.4} /></span>
              <p className="eyebrow">UM NOVO CAPÍTULO COMEÇA</p>
              <h2 id="confirmation-title" className="display-title confirmation-title">Compromisso Iniciado</h2>
              <p className="confirmation-message">Um sim guardado com carinho, neste instante.</p>
              <time className="confirmation-time" dateTime={accepted.timestamp.toISOString()}>{accepted.timeLabel}</time>
              <p className="confirmation-date">{accepted.dateLabel}</p>
            </motion.article>
          ) : (
            <motion.div
              key="question"
              className="proposal-question"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="eyebrow">{proposal.chapter}</p>
              <h2 id="proposal-heading" className="display-title proposal-title">{proposal.question}</h2>
              <p className="body-copy proposal-description">{proposal.description}</p>
              <button className="accept-button" type="button" onClick={confirm}>
                Sim, eu aceito <Heart size={16} strokeWidth={1.5} aria-hidden="true" />
              </button>
              <div className="no-zone" ref={noZoneRef} onPointerMove={moveNoButton}>
                <button
                  ref={noButtonRef}
                  className="decline-button"
                  type="button"
                  style={noPosition ? { left: noPosition.x, top: noPosition.y, transform: "none" } : undefined}
                  onClick={() => setDeclined(true)}
                >
                  {noReplies[Math.min(attempts, noReplies.length - 1)]}
                </button>
              </div>
              <p className="response-message" aria-live="polite">
                {declined ? "Obrigada por responder com sinceridade. Seu não também é respeitado." : ""}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <span className="section-index" aria-hidden="true">04 <span /> 04</span>
    </section>
  );
}
