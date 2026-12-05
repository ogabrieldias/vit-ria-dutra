"use client";

import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Heart } from "lucide-react";
import { LiveCounter } from "@/components/live-counter";
import { GoldParticles } from "@/components/gold-particles";
import { AudioPlayer } from "@/components/audio-player";
import { AllianceCertificate } from "@/components/alliance-certificate";
import { SITE_CONFIG } from "@/config/proposal";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

type Acceptance = { timestamp: Date; dateLabel: string; timeLabel: string };
type ButtonMotionState = { x: number; y: number; rotate: number };
type Spark = { id: number; x: number; y: number };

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
  const [motionState, setMotionState] = useState<ButtonMotionState>({ x: 0, y: 0, rotate: 0 });
  const [sparks, setSparks] = useState<Spark[]>([]);
  const [accepted, setAccepted] = useState<Acceptance | null>(null);

  const dodge = (pointerX?: number, pointerY?: number) => {
    if (!noZoneRef.current || !noButtonRef.current || accepted) return;
    const zone = noZoneRef.current.getBoundingClientRect();
    const button = noButtonRef.current.getBoundingClientRect();

    const maxX = Math.max(50, (zone.width - button.width) / 2 - 20);
    const maxY = Math.max(35, (zone.height - button.height) / 2 - 20);

    let targetX = 0;
    let targetY = 0;
    let targetRotate = 0;

    if (pointerX !== undefined && pointerY !== undefined) {
      let dx = motionState.x - pointerX;
      let dy = motionState.y - pointerY;
      const len = Math.hypot(dx, dy);

      if (len < 1) {
        dx = (Math.random() - 0.5) * 2;
        dy = (Math.random() - 0.5) * 2;
      } else {
        dx /= len;
        dy /= len;
      }

      // Tangential deflection (-25deg to +25deg) for agile evasion
      const angleOffset = (Math.random() - 0.5) * 0.9;
      const cosA = Math.cos(angleOffset);
      const sinA = Math.sin(angleOffset);
      const deflectX = dx * cosA - dy * sinA;
      const deflectY = dx * sinA + dy * cosA;

      // Substantial jump distance: 170px to 280px
      const jumpDist = 170 + Math.random() * 110;
      targetX = motionState.x + deflectX * jumpDist;
      targetY = motionState.y + deflectY * jumpDist;

      // Ricochet across bounds so the button cannot be trapped in a corner
      if (targetX > maxX) {
        targetX = -maxX + Math.random() * (maxX * 0.7);
      } else if (targetX < -maxX) {
        targetX = maxX - Math.random() * (maxX * 0.7);
      }

      if (targetY > maxY) {
        targetY = -maxY + Math.random() * (maxY * 0.7);
      } else if (targetY < -maxY) {
        targetY = maxY - Math.random() * (maxY * 0.7);
      }

      targetRotate = targetX - motionState.x > 0 ? 12 : -12;
    } else {
      targetX = (Math.random() > 0.5 ? 1 : -1) * (maxX * (0.6 + Math.random() * 0.35));
      targetY = (Math.random() > 0.5 ? 1 : -1) * (maxY * (0.6 + Math.random() * 0.35));
      targetRotate = (Math.random() - 0.5) * 22;
    }

    const sparkId = Date.now() + Math.random();
    setSparks((prev) => [...prev.slice(-3), { id: sparkId, x: motionState.x, y: motionState.y }]);

    setMotionState({
      x: targetX,
      y: targetY,
      rotate: targetRotate,
    });
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!noZoneRef.current || !noButtonRef.current || accepted) return;
    const zone = noZoneRef.current.getBoundingClientRect();
    const zoneCenterX = zone.left + zone.width / 2;
    const zoneCenterY = zone.top + zone.height / 2;

    const pointerX = event.clientX - zoneCenterX;
    const pointerY = event.clientY - zoneCenterY;

    if (Math.hypot(pointerX - motionState.x, pointerY - motionState.y) < 130) {
      dodge(pointerX, pointerY);
    }
  };

  const confirm = () => setAccepted(formatAcceptance(new Date()));

  return (
    <section id="alianca" className="experience-section proposal-section" aria-labelledby="proposal-heading">
      <div className="section-inner proposal-inner">
        <AudioPlayer music={proposal.music} compact delay={0.08} className="proposal-music" />

        <LiveCounter />

        <div className="proposal-divider" aria-hidden="true"><span /></div>
        <AnimatePresence mode="wait" initial={false}>
          {accepted ? (
            <div key="accepted-wrapper" className="w-full flex flex-col items-center">
              <motion.article
                key="accepted"
                className="confirmation-card"
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.4, ease: EASE_OUT }}
                aria-live="polite"
                aria-labelledby="confirmation-title"
              >
                <GoldParticles active />
                <span className="confirmation-mark" aria-hidden="true"><Heart size={18} strokeWidth={1.4} /></span>
                <p className="eyebrow">{SITE_CONFIG.coupleNames} • UM NOVO CAPÍTULO COMEÇA</p>
                <h2 id="confirmation-title" className="display-title confirmation-title">Compromisso Iniciado</h2>
                <p className="confirmation-message">Um sim guardado com carinho, neste instante.</p>
                <time className="confirmation-time" dateTime={accepted.timestamp.toISOString()}>{accepted.timeLabel}</time>
                <p className="confirmation-date">{accepted.dateLabel}</p>
              </motion.article>

              <AllianceCertificate />
            </div>
          ) : (
            <motion.div
              key="question"
              className="proposal-question"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: EASE_OUT }}
            >
              <p className="eyebrow">{proposal.chapter}</p>
              <h2 id="proposal-heading" className="display-title proposal-title">{proposal.question}</h2>
              <p className="body-copy proposal-description">{proposal.description}</p>
              <button className="accept-button" type="button" onClick={confirm}>
                {proposal.acceptLabel} <Heart size={16} strokeWidth={1.5} aria-hidden="true" />
              </button>
              <div className="no-zone" ref={noZoneRef} onPointerMove={handlePointerMove}>
                <AnimatePresence>
                  {sparks.map((spark) => (
                    <motion.span
                      key={spark.id}
                      className="dodge-spark"
                      initial={{ opacity: 0.8, scale: 0.6 }}
                      animate={{ opacity: 0, scale: 1.8, y: -12 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.45, ease: EASE_OUT }}
                      style={{
                        left: `calc(50% + ${spark.x}px)`,
                        top: `calc(50% + ${spark.y}px)`,
                      }}
                    />
                  ))}
                </AnimatePresence>
                <motion.button
                  ref={noButtonRef}
                  className="decline-button"
                  type="button"
                  animate={
                    reduceMotion
                      ? { x: motionState.x, y: motionState.y }
                      : {
                          x: motionState.x,
                          y: motionState.y,
                          rotate: motionState.rotate,
                          scale: [1, 0.93, 1.07, 1],
                        }
                  }
                  transition={
                    reduceMotion
                      ? { duration: 0.1 }
                      : {
                          type: "spring",
                          stiffness: 440,
                          damping: 23,
                          mass: 0.55,
                        }
                  }
                  onMouseEnter={(e) => {
                    const zone = noZoneRef.current?.getBoundingClientRect();
                    if (zone) {
                      const zoneCenterX = zone.left + zone.width / 2;
                      const zoneCenterY = zone.top + zone.height / 2;
                      dodge(e.clientX - zoneCenterX, e.clientY - zoneCenterY);
                    } else {
                      dodge();
                    }
                  }}
                  onTouchStart={(e) => {
                    e.preventDefault();
                    dodge();
                  }}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    dodge();
                  }}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    dodge();
                  }}
                >
                  Não
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <span className="section-index" aria-hidden="true">05 <span /> 05</span>
    </section>
  );
}
