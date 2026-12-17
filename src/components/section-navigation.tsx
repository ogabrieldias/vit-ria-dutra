"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { Lock, LockOpen, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ChapterId } from "@/config/proposal";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const VALID_PASSWORD = "Administrator";

export type NavTargetId = ChapterId | "raspadinha";

export const NAV_ROUTE_ITEMS: ReadonlyArray<{
  id: NavTargetId;
  href: string;
  label: string;
  hashLabel: string;
}> = [
  { id: "raspadinha", href: "/#raspadinha", label: "Raspadinha", hashLabel: "#raspadinha" },
  { id: "buque", href: "/#buque", label: "Buquê", hashLabel: "#buque" },
  { id: "versiculo", href: "/#versiculo", label: "Versículo", hashLabel: "#versiculo" },
  { id: "devocional", href: "/#devocional", label: "Devocional", hashLabel: "#devocional" },
  { id: "girassol", href: "/#girassol", label: "Girassol", hashLabel: "#girassol" },
  { id: "alianca", href: "/#alianca", label: "Aliança", hashLabel: "#alianca" },
  { id: "certificado", href: "/#certificado", label: "Certificado", hashLabel: "#certificado" },
  { id: "poemas", href: "/#poemas", label: "Poemas", hashLabel: "#poemas" },
];

/**
 * Autenticação mantida exclusivamente em memória (sem localStorage/sessionStorage).
 * Toda vez que o site for reaberto ou recarregado, volta bloqueado e solicita a senha.
 */
let isNavUnlockedInMemory = false;
const authListeners = new Set<() => void>();

function readNavAuthSnapshot(): boolean {
  return isNavUnlockedInMemory;
}

function getServerNavAuthSnapshot(): boolean {
  return false;
}

function subscribeNavAuth(callback: () => void): () => void {
  authListeners.add(callback);
  return () => {
    authListeners.delete(callback);
  };
}

export function useChaptersNavAuth(): boolean {
  return useSyncExternalStore(
    subscribeNavAuth,
    readNavAuthSnapshot,
    getServerNavAuthSnapshot,
  );
}

function setNavAuthInMemory(unlocked: boolean): void {
  isNavUnlockedInMemory = unlocked;
  authListeners.forEach((listener) => listener());
}

export function SectionNavigation({
  currentChapter,
}: {
  currentChapter: NavTargetId;
}) {
  const reduceMotion = useReducedMotion();
  const isAuthenticated = useChaptersNavAuth();

  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  useEffect(() => {
    if (!isPasswordModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsPasswordModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isPasswordModalOpen]);

  const handleOpenAuth = () => {
    setPasswordInput("");
    setPasswordError(null);
    setIsPasswordModalOpen(true);
  };

  const handlePasswordSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (passwordInput.trim() !== VALID_PASSWORD) {
      setPasswordError("Senha incorreta.");
      setShakeKey((prev) => prev + 1);
      return;
    }
    setNavAuthInMemory(true);
    setPasswordInput("");
    setPasswordError(null);
    setIsPasswordModalOpen(false);
  };

  const handleLock = () => {
    setNavAuthInMemory(false);
  };

  return (
    <>
      <AnimatePresence mode="wait" initial={false}>
        {!isAuthenticated ? (
          <motion.div
            key="locked-pill"
            initial={reduceMotion ? false : { opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.96 }}
            transition={{ type: "spring", duration: 0.34, bounce: 0 }}
            className="fixed top-4 right-4 z-40"
          >
            <motion.button
              type="button"
              onClick={handleOpenAuth}
              aria-expanded={isPasswordModalOpen}
              aria-label="Desbloquear barra de capítulos"
              whileTap={reduceMotion ? undefined : { scale: 0.96 }}
              transition={{ type: "spring", duration: 0.25, bounce: 0 }}
              className="apple-glass inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#BCA6FF]/22 px-4 py-2 font-mono text-[0.65rem] uppercase tracking-[0.14em] text-[#DDD0FF] transition-colors hover:border-[#9671F6]/55 hover:text-[#F5F2FF] cursor-pointer"
            >
              <Lock size={12} strokeWidth={1.6} aria-hidden="true" className="text-[#BCA6FF]" />
              <span>Capítulos</span>
            </motion.button>
          </motion.div>
        ) : (
          <motion.header
            key="unlocked-navbar"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.98 }}
            transition={{ type: "spring", duration: 0.4, bounce: 0 }}
            className="fixed top-3 left-1/2 z-40 w-[min(95vw,940px)] -translate-x-1/2"
          >
            <nav
              aria-label="Barra de navegação dos capítulos"
              className="apple-glass flex items-center gap-1.5 rounded-2xl border border-[#BCA6FF]/25 px-2 py-1.5"
            >
              <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
                {NAV_ROUTE_ITEMS.map((item) => {
                  const isActive = currentChapter === item.id;
                  return (
                    <a
                      key={item.id}
                      href={item.href}
                      aria-current={isActive ? "page" : undefined}
                      className={`relative shrink-0 rounded-xl px-3 py-1.5 transition-colors active:scale-[0.97] ${
                        isActive
                          ? "text-[#F5F2FF]"
                          : "text-[#DDD0FF]/85 hover:text-[#F5F2FF]"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="apple-active-nav-pill"
                          transition={{ type: "spring", duration: 0.36, bounce: 0 }}
                          className="absolute inset-0 rounded-xl border border-[#9671F6]/55 bg-[#6C44D9]/35 shadow-[inset_0_1px_0_rgba(245,242,255,0.16)]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10 flex flex-col items-start leading-tight">
                        <span className="text-[0.76rem] font-medium whitespace-nowrap">
                          {item.label}
                        </span>
                        <span className="font-mono text-[0.54rem] tracking-[0.04em] text-[#BCA6FF]/85 whitespace-nowrap">
                          {item.hashLabel}
                        </span>
                      </span>
                    </a>
                  );
                })}
              </div>

              <div className="h-6 w-px shrink-0 bg-[#BCA6FF]/15" aria-hidden="true" />

              <motion.button
                type="button"
                onClick={handleLock}
                whileTap={reduceMotion ? undefined : { scale: 0.95 }}
                transition={{ type: "spring", duration: 0.25, bounce: 0 }}
                aria-label="Bloquear barra de capítulos"
                title="Bloquear navegação"
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-[#BCA6FF]/20 bg-[#4B2E83]/25 px-2.5 font-mono text-[0.58rem] uppercase tracking-[0.12em] text-[#DDD0FF] transition-colors hover:border-[#9671F6]/50 hover:text-[#F5F2FF] cursor-pointer"
              >
                <LockOpen size={12} strokeWidth={1.6} aria-hidden="true" className="text-[#BCA6FF]" />
                <span className="hidden sm:inline">Bloquear</span>
              </motion.button>
            </nav>
          </motion.header>
        )}
      </AnimatePresence>

      {/* Password Gate Modal */}
      <AnimatePresence>
        {isPasswordModalOpen && !isAuthenticated && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#08060f]/75 px-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="chapters-auth-title"
          >
            <div
              className="fixed inset-0"
              onClick={() => setIsPasswordModalOpen(false)}
              aria-hidden="true"
            />
            <motion.form
              key={shakeKey}
              onSubmit={handlePasswordSubmit}
              initial={
                reduceMotion
                  ? { opacity: 0 }
                  : shakeKey > 0
                    ? { x: -6 }
                    : { opacity: 0, scale: 0.94, y: 8 }
              }
              animate={{ opacity: 1, scale: 1, y: 0, x: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 6 }}
              transition={{ type: "spring", duration: 0.34, bounce: shakeKey > 0 ? 0.35 : 0 }}
              className="apple-glass relative z-10 w-full max-w-xs rounded-2xl border border-[#BCA6FF]/25 p-5 shadow-[0_28px_70px_rgba(8,6,15,0.88)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-mono text-[0.62rem] uppercase tracking-[0.16em] text-[#BCA6FF]">
                  <Lock size={12} strokeWidth={1.6} aria-hidden="true" />
                  <span id="chapters-auth-title">Acesso aos Capítulos</span>
                </span>
                <button
                  type="button"
                  onClick={() => setIsPasswordModalOpen(false)}
                  aria-label="Fechar"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#DDD0FF] transition-colors hover:bg-[#4B2E83]/35 hover:text-[#F5F2FF] active:scale-[0.95] cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>

              <label htmlFor="chapters-password-input" className="sr-only">
                Senha de acesso
              </label>
              <input
                id="chapters-password-input"
                type="password"
                autoFocus
                autoComplete="off"
                value={passwordInput}
                onChange={(e) => {
                  setPasswordInput(e.target.value);
                  if (passwordError) setPasswordError(null);
                }}
                placeholder="Digite a senha"
                className="mt-4 w-full rounded-xl border border-[#BCA6FF]/22 bg-[#08060f]/90 px-3.5 py-2.5 text-sm text-[#F5F2FF] placeholder:text-[#DDD0FF]/45 focus:border-[#9671F6] focus:outline-none"
              />

              {passwordError && (
                <p className="mt-2 text-xs text-rose-300" role="alert">
                  {passwordError}
                </p>
              )}

              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsPasswordModalOpen(false)}
                  className="min-h-[38px] rounded-full border border-[#BCA6FF]/20 px-3.5 py-1.5 text-xs text-[#DDD0FF] transition-colors hover:text-[#F5F2FF] active:scale-[0.97] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={!passwordInput.trim()}
                  className="min-h-[38px] rounded-full border border-[#9671F6]/60 bg-[#6C44D9]/40 px-4 py-1.5 text-xs font-medium text-[#F5F2FF] shadow-[inset_0_1px_0_rgba(245,242,255,0.16)] transition-colors hover:bg-[#6C44D9]/55 active:scale-[0.97] disabled:opacity-45 cursor-pointer"
                >
                  Entrar
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
