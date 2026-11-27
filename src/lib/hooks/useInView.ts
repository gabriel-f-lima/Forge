"use client";

import { useEffect, useState, type RefObject } from "react";

interface Options {
  /** Mantém `true` depois da primeira entrada. */
  once?: boolean;
  rootMargin?: string;
  threshold?: number;
}

/**
 * Observadores compartilhados por configuração — dezenas de elementos
 * animados usam poucos IntersectionObservers.
 */
const observers = new Map<string, { io: IntersectionObserver; callbacks: Map<Element, (v: boolean) => void> }>();

function getObserver(rootMargin: string, threshold: number) {
  const key = `${rootMargin}|${threshold}`;
  let entry = observers.get(key);
  if (!entry) {
    const callbacks = new Map<Element, (v: boolean) => void>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) callbacks.get(e.target)?.(e.isIntersecting);
      },
      { rootMargin, threshold },
    );
    entry = { io, callbacks };
    observers.set(key, entry);
  }
  return entry;
}

export function useInView<T extends Element>(ref: RefObject<T | null>, options: Options = {}): boolean {
  const { once = true, rootMargin = "0px 0px -10% 0px", threshold = 0 } = options;
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const { io, callbacks } = getObserver(rootMargin, threshold);
    callbacks.set(el, (visible) => {
      if (visible) {
        setInView(true);
        if (once) {
          io.unobserve(el);
          callbacks.delete(el);
        }
      } else if (!once) {
        setInView(false);
      }
    });
    io.observe(el);
    return () => {
      io.unobserve(el);
      callbacks.delete(el);
    };
  }, [ref, once, rootMargin, threshold]);

  return inView;
}
