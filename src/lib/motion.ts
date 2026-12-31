"use client";

import { useEffect, useRef } from "react";

export function useStrokeDraw<T extends SVGGeometryElement>(d: string) {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const len = el.getTotalLength();
    el.style.setProperty("--path-len", String(len));
    el.classList.add("chart-stroke");
  }, [d]);
  return ref;
}
