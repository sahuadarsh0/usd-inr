import { useEffect, useRef, useState } from 'react';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Smoothly interpolates a numeric readout toward `target` using cubic ease-out.
 * Snaps cleanly on initial mount and when prefers-reduced-motion is active.
 */
export function useAnimatedNumber(target: number, durationMs = 220): number {
  const [display, setDisplay] = useState<number>(target);
  const currentRef = useRef<number>(target);
  const rafRef = useRef<number | null>(null);
  const reduced = prefersReducedMotion();

  useEffect(() => {
    if (!Number.isFinite(target) || reduced) {
      currentRef.current = target;
      return;
    }

    const startVal = Number.isFinite(currentRef.current) ? currentRef.current : target;
    if (Math.abs(target - startVal) < 1e-6) {
      currentRef.current = target;
      return;
    }

    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = startVal + (target - startVal) * eased;
      currentRef.current = next;
      setDisplay(next);

      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        currentRef.current = target;
        setDisplay(target);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [target, durationMs, reduced]);

  return reduced || !Number.isFinite(target) ? target : display;
}
