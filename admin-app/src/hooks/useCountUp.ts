'use client';

import * as React from 'react';

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = React.useState(false);

  React.useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const frameId = requestAnimationFrame(() => setReduced(query.matches));
    const onChange = () => setReduced(query.matches);
    query.addEventListener('change', onChange);
    return () => {
      cancelAnimationFrame(frameId);
      query.removeEventListener('change', onChange);
    };
  }, []);

  return reduced;
}

export function useCountUp(target: number, reduced: boolean) {
  const [display, setDisplay] = React.useState(reduced ? target : 0);

  React.useEffect(() => {
    let frame = 0;
    if (reduced) {
      frame = requestAnimationFrame(() => setDisplay(target));
      return () => cancelAnimationFrame(frame);
    }
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 560);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, reduced]);

  return display;
}
