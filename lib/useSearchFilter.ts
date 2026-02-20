"use client";
import { useMemo } from "react";

export function useSearchFilter<T>(
  items: T[],
  q: string,
  pick: (x: T) => string[]
) {
  return useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items;
    return items.filter((x) =>
      pick(x).some((v) => (v || "").toLowerCase().includes(s))
    );
  }, [items, q, pick]);
}