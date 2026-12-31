"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export type ScratchStepDefinition = {
  id: string;
  label: string;
};

export type ScratchStep = ScratchStepDefinition & {
  /** Verdadeiro quando a tag NFC correspondente ao presente já foi lida */
  unlocked: boolean;
  /** Verdadeiro quando esta peça específica já foi raspada (>= 65%) */
  completed: boolean;
};

export type ScratchProgressContextValue = {
  steps: readonly ScratchStep[];
  originChapterId: string | null;
  currentStepIndex: number;
  unlockedCount: number;
  completedCount: number;
  isAllCompleted: boolean;
  setOriginChapter: (chapterId: string | null) => void;
  openChapterScratch: (chapterId: string) => void;
  unlockStep: (stepId: string) => void;
  completeStep: (stepId: string) => void;
  isStepUnlocked: (stepId: string) => boolean;
  isStepCompleted: (stepId: string) => boolean;
  resetProgress: () => void;
};

/**
 * Mapeamento das 4 peças da raspadinha vinculadas às rotas NFC:
 * - #buque      -> Peça 1 (Buquê)
 * - #girassol   -> Peça 2 (Girassol)
 * - #versiculo  -> Peça 3 (Versículo)
 * - #devocional -> Peça 4 (Devocional)
 * Nota: #alianca não faz parte das 4 peças da raspadinha (fluxo próprio de Certificado de Compromisso).
 */
export const DEFAULT_SCRATCH_STEPS: readonly ScratchStepDefinition[] = [
  { id: "buque", label: "Buquê" },
  { id: "girassol", label: "Girassol" },
  { id: "versiculo", label: "Versículo" },
  { id: "devocional", label: "Devocional" },
];

const DEFAULT_STORAGE_KEY = "scratch-puzzle-progress:v3";

type PersistedState = {
  unlockedIds: string[];
  completedIds: string[];
  originChapterId: string | null;
};

type ProgressSnapshot = {
  steps: readonly ScratchStep[];
  originChapterId: string | null;
};

const ScratchProgressContext = createContext<ScratchProgressContextValue | null>(
  null,
);

const snapshotCache = new Map<
  string,
  { raw: string | null; snapshot: ProgressSnapshot }
>();

const serverSnapshotCache = new Map<string, ProgressSnapshot>();
const listeners = new Set<() => void>();

function buildSignature(
  storageKey: string,
  definitions: readonly ScratchStepDefinition[],
): string {
  return `${storageKey}::${definitions.map((d) => `${d.id}:${d.label}`).join("|")}`;
}

function buildStepsFromState(
  definitions: readonly ScratchStepDefinition[],
  unlockedIds: ReadonlySet<string>,
  completedIds: ReadonlySet<string>,
): readonly ScratchStep[] {
  return definitions.map((def) => {
    const unlocked = unlockedIds.has(def.id);
    const completed = unlocked && completedIds.has(def.id);

    return {
      id: def.id,
      label: def.label,
      unlocked,
      completed,
    };
  });
}

function getServerSnapshotData(
  signature: string,
  definitions: readonly ScratchStepDefinition[],
): ProgressSnapshot {
  const cached = serverSnapshotCache.get(signature);
  if (cached) return cached;

  // Todas as peças iniciam bloqueadas e sem capítulo de origem definido
  const initial: ProgressSnapshot = {
    steps: buildStepsFromState(definitions, new Set(), new Set()),
    originChapterId: null,
  };
  serverSnapshotCache.set(signature, initial);
  return initial;
}

function parsePersistedState(raw: string | null): {
  unlockedIds: Set<string>;
  completedIds: Set<string>;
  originChapterId: string | null;
} {
  if (!raw) {
    return {
      unlockedIds: new Set(),
      completedIds: new Set(),
      originChapterId: null,
    };
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === "object" && parsed !== null) {
      const record = parsed as Partial<PersistedState>;
      const unlockedIds = new Set(
        Array.isArray(record.unlockedIds)
          ? record.unlockedIds.filter((id): id is string => typeof id === "string")
          : [],
      );
      const completedIds = new Set(
        Array.isArray(record.completedIds)
          ? record.completedIds.filter((id): id is string => typeof id === "string")
          : [],
      );
      const originChapterId =
        typeof record.originChapterId === "string" &&
        record.originChapterId.trim().length > 0
          ? record.originChapterId
          : null;

      return { unlockedIds, completedIds, originChapterId };
    }
  } catch {
    // Ignore malformed localStorage entries and fall back to locked state
  }

  return {
    unlockedIds: new Set(),
    completedIds: new Set(),
    originChapterId: null,
  };
}

function getClientSnapshotData(
  storageKey: string,
  signature: string,
  definitions: readonly ScratchStepDefinition[],
): ProgressSnapshot {
  if (typeof window === "undefined") {
    return getServerSnapshotData(signature, definitions);
  }

  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(storageKey);
  } catch {
    return getServerSnapshotData(signature, definitions);
  }

  const cached = snapshotCache.get(signature);
  if (cached && cached.raw === raw) {
    return cached.snapshot;
  }

  const { unlockedIds, completedIds, originChapterId } = parsePersistedState(raw);
  const snapshot: ProgressSnapshot = {
    steps: buildStepsFromState(definitions, unlockedIds, completedIds),
    originChapterId,
  };
  snapshotCache.set(signature, { raw, snapshot });
  return snapshot;
}

function persistState(storageKey: string, payload: PersistedState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
  listeners.forEach((listener) => listener());
}

function subscribeToProgress(callback: () => void): () => void {
  listeners.add(callback);

  const onStorage = () => callback();
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }

  return () => {
    listeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

export type ScratchProgressProviderProps = {
  children: ReactNode;
  initialSteps?: readonly ScratchStepDefinition[];
  storageKey?: string;
};

/**
 * Global NFC-driven state provider for the progressive scratch-off puzzle.
 * Tracks unlockedIds, completedIds, and originChapterId in localStorage.
 */
export function ScratchProgressProvider({
  children,
  initialSteps = DEFAULT_SCRATCH_STEPS,
  storageKey = DEFAULT_STORAGE_KEY,
}: ScratchProgressProviderProps) {
  const signature = useMemo(
    () => buildSignature(storageKey, initialSteps),
    [storageKey, initialSteps],
  );

  const getSnapshot = useCallback(
    () => getClientSnapshotData(storageKey, signature, initialSteps),
    [storageKey, signature, initialSteps],
  );

  const getServerSnapshot = useCallback(
    () => getServerSnapshotData(signature, initialSteps),
    [signature, initialSteps],
  );

  const { steps, originChapterId } = useSyncExternalStore(
    subscribeToProgress,
    getSnapshot,
    getServerSnapshot,
  );

  const setOriginChapter = useCallback(
    (chapterId: string | null) => {
      const current = getClientSnapshotData(storageKey, signature, initialSteps);
      if (current.originChapterId === chapterId) return;

      persistState(storageKey, {
        unlockedIds: current.steps.filter((s) => s.unlocked).map((s) => s.id),
        completedIds: current.steps.filter((s) => s.completed).map((s) => s.id),
        originChapterId: chapterId,
      });
    },
    [storageKey, signature, initialSteps],
  );

  const openChapterScratch = useCallback(
    (chapterId: string) => {
      const current = getClientSnapshotData(storageKey, signature, initialSteps);
      const target = current.steps.find((step) => step.id === chapterId);

      const shouldUnlock = Boolean(target && !target.unlocked);
      const shouldUpdateOrigin = current.originChapterId !== chapterId;
      if (!shouldUnlock && !shouldUpdateOrigin) return;

      persistState(storageKey, {
        unlockedIds: current.steps
          .filter((s) => s.unlocked || s.id === chapterId)
          .map((s) => s.id),
        completedIds: current.steps.filter((s) => s.completed).map((s) => s.id),
        originChapterId: chapterId,
      });
    },
    [storageKey, signature, initialSteps],
  );

  const unlockStep = useCallback(
    (stepId: string) => {
      const current = getClientSnapshotData(storageKey, signature, initialSteps);
      const target = current.steps.find((step) => step.id === stepId);
      if (!target || target.unlocked) return;

      persistState(storageKey, {
        unlockedIds: current.steps
          .filter((step) => step.unlocked || step.id === stepId)
          .map((step) => step.id),
        completedIds: current.steps
          .filter((step) => step.completed)
          .map((step) => step.id),
        originChapterId: current.originChapterId,
      });
    },
    [storageKey, signature, initialSteps],
  );

  const completeStep = useCallback(
    (stepId: string) => {
      const current = getClientSnapshotData(storageKey, signature, initialSteps);
      const target = current.steps.find((step) => step.id === stepId);
      if (!target || !target.unlocked || target.completed) return;

      persistState(storageKey, {
        unlockedIds: current.steps
          .filter((step) => step.unlocked)
          .map((step) => step.id),
        completedIds: current.steps
          .filter((step) => step.completed || step.id === stepId)
          .map((step) => step.id),
        originChapterId: current.originChapterId,
      });
    },
    [storageKey, signature, initialSteps],
  );

  const resetProgress = useCallback(() => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        // Ignore storage errors
      }
    }
    snapshotCache.delete(signature);
    listeners.forEach((listener) => listener());
  }, [storageKey, signature]);

  const isStepUnlocked = useCallback(
    (stepId: string) => steps.some((step) => step.id === stepId && step.unlocked),
    [steps],
  );

  const isStepCompleted = useCallback(
    (stepId: string) => steps.some((step) => step.id === stepId && step.completed),
    [steps],
  );

  const unlockedCount = useMemo(
    () => steps.filter((step) => step.unlocked).length,
    [steps],
  );

  const completedCount = useMemo(
    () => steps.filter((step) => step.completed).length,
    [steps],
  );

  const isAllCompleted = steps.length > 0 && completedCount === steps.length;

  const currentStepIndex = useMemo(() => {
    const firstUnlockedPending = steps.findIndex(
      (step) => step.unlocked && !step.completed,
    );
    if (firstUnlockedPending !== -1) return firstUnlockedPending;
    const firstPending = steps.findIndex((step) => !step.completed);
    return firstPending === -1 ? Math.max(0, steps.length - 1) : firstPending;
  }, [steps]);

  const value = useMemo<ScratchProgressContextValue>(
    () => ({
      steps,
      originChapterId,
      currentStepIndex,
      unlockedCount,
      completedCount,
      isAllCompleted,
      setOriginChapter,
      openChapterScratch,
      unlockStep,
      completeStep,
      isStepUnlocked,
      isStepCompleted,
      resetProgress,
    }),
    [
      steps,
      originChapterId,
      currentStepIndex,
      unlockedCount,
      completedCount,
      isAllCompleted,
      setOriginChapter,
      openChapterScratch,
      unlockStep,
      completeStep,
      isStepUnlocked,
      isStepCompleted,
      resetProgress,
    ],
  );

  return (
    <ScratchProgressContext.Provider value={value}>
      {children}
    </ScratchProgressContext.Provider>
  );
}

export function useScratchProgress(): ScratchProgressContextValue {
  const context = useContext(ScratchProgressContext);
  if (!context) {
    throw new Error(
      "useScratchProgress deve ser usado dentro de um ScratchProgressProvider.",
    );
  }
  return context;
}
