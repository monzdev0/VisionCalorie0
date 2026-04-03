import { useState, useCallback } from "react";

const FREE_LIMIT = 3;

export type GatedFeature = "fitness" | "focus";

function getKey(feature: GatedFeature) {
  return `cv_${feature}_uses`;
}

function readUses(feature: GatedFeature): number {
  try {
    return parseInt(localStorage.getItem(getKey(feature)) || "0", 10);
  } catch {
    return 0;
  }
}

export function useFeatureGate(feature: GatedFeature) {
  const [uses, setUses] = useState(() => readUses(feature));

  const increment = useCallback(() => {
    const next = uses + 1;
    try {
      localStorage.setItem(getKey(feature), String(next));
    } catch {}
    setUses(next);
  }, [feature, uses]);

  const remaining = Math.max(0, FREE_LIMIT - uses);
  const hasReachedLimit = uses >= FREE_LIMIT;
  const isLastFree = remaining === 1;
  const isWarning = remaining <= 1;

  return { uses, remaining, hasReachedLimit, isLastFree, isWarning, increment, limit: FREE_LIMIT };
}
