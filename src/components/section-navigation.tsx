"use client";

import { useEffect, useState } from "react";
import { Compass, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useScratchProgress } from "@/context/ScratchProgressContext";
import type { ChapterId } from "@/config/proposal";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const CHAPTER_MENU_ITEMS: ReadonlyArray<{
  id: ChapterId;
  code: string;
  label: string;
  alwaysVisible?: boolean;
}> = [
  { id: "buque", code: "01", label: "Buquê • O início" },
  { id: "versiculo", code: "02", label: "Versículo • Nossa base" },
  { id: "devocional", code: "03", label: "Devocional • Caminhada" },
  { id: "girassol", code: "04", label: "Girassol • Sua luz" },
  { id: "alianca", code: "05", label: "Aliança • O pedido" },
  { id: "certificado", code: "06", label: "Certificado" },
  { id: "poemas", code: "07", label: "Coletânea de Poemas", alwaysVisible: true },
];

export function SectionNavigation({
  currentChapter,
}: {
  currentChapter: ChapterId;
}) {
  const reduceMotion = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const { isStepUnlocked } = useScratchProgress();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  // Exibe apenas a rota atual, Poemas e capítulos já liberados via NFC
  const visibleItems = CHAPTER_MENU_ITEMS.filter(
    (item) =>
      item.alwaysVisible ||
      item.id === currentChapter ||
      isStepUnlocked(item.id),
  );

  return (
    <>
      <div className="fixed top-4 right-4 z-30">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-expanded={isOpen}
          aria-label="Abrir navegação entre capítulos"
          className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#BCA6FF]/20 bg-[#120d1d]/85 px-4 py-2 font-mono text-[0.65rem] uppercase tracking-[0.14em] text-[#DDD0FF] shadow-[0_12px_32px_rgba(8,6,15,0.55),inset_0_1px_0_rgba(245,242,255,0.08)] backdrop-blur-md transition-[border-color,background-color,transform] duration-200 hover:border-[#9671F6]/50 hover:text-[#F5F2FF] active:scale-[0.97] cursor-pointer"
        >
          <Compass size={13} strokeWidth={1.6} aria-hidden="true" className="text-[#BCA6FF]" />
          <span>Capítulos</span>
        </button>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            className="fixed inset-0 z-50 flex justify-end bg-[#08060f]/70 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-label="Navegação rápida entre capítulos"
          >
            <div
              className="flex-1"
              onClick={() => setIsOpen(false)}
              aria-hidden="true"
            />

            <motion.aside
              initial={reduceMotion ? { opacity: 0 } : { x: "100%" }}
              animate={{ x: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { x: "100%" }}
              transition={{ duration: 0.3, ease: EASE_OUT }}
              className="flex h-full w-full max-w-xs flex-col overflow-y-auto border-l border-[#BCA6FF]/20 bg-[#08060f]/95 p-6 backdrop-blur-xl"
            >
              <div className="flex items-center justify-between gap-2 border-b border-[#BCA6FF]/15 pb-4">
                <div>
                  <p className="font-mono text-[0.6rem] uppercase tracking-[0.18em] text-[#BCA6FF]">
                    Navegação NFC
                  </p>
                  <h2 className="mt-1 font-serif text-2xl text-[#F5F2FF]">
                    Capítulos
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Fechar menu"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#BCA6FF]/20 text-[#DDD0FF] hover:border-[#9671F6]/50 hover:text-[#F5F2FF] cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <nav aria-label="Rotas disponíveis" className="mt-5 flex flex-col gap-2">
                <a
                  href="#raspadinha"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center justify-between rounded-xl border border-[#BCA6FF]/15 bg-[#120d1d]/80 px-3.5 py-2.5 text-sm text-[#DDD0FF] transition-colors hover:border-[#9671F6]/45 hover:text-[#F5F2FF]"
                >
                  <span className="font-serif text-lg">Raspadinha</span>
                  <span className="font-mono text-[0.58rem] uppercase tracking-[0.14em] text-[#BCA6FF]">
                    Início
                  </span>
                </a>

                {visibleItems.map((item) => {
                  const isActive = currentChapter === item.id;
                  return (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      onClick={() => setIsOpen(false)}
                      aria-current={isActive ? "page" : undefined}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 transition-colors ${
                        isActive
                          ? "border-[#9671F6]/60 bg-[#6C44D9]/25 text-[#F5F2FF]"
                          : "border-[#BCA6FF]/12 bg-[#120d1d]/65 text-[#DDD0FF] hover:border-[#9671F6]/45 hover:text-[#F5F2FF]"
                      }`}
                    >
                      <span className="text-sm">{item.label}</span>
                      <span className="font-mono text-[0.6rem] text-[#BCA6FF]">
                        {item.code}
                      </span>
                    </a>
                  );
                })}
              </nav>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
