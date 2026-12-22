'use client';
import { useEffect, useRef, useState } from 'react';

export function useScene(count: number) {
  const ref = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const element = ref.current!;
    let frame = 0;
    const update = () => {
      frame = 0;
      const box = element.getBoundingClientRect();
      const offset = element.firstElementChild as HTMLElement;
      const top = parseFloat(getComputedStyle(offset).top) || 0;
      const progress = Math.max(
        0,
        Math.min(1, (top - box.top) / Math.max(1, box.height - offset.offsetHeight)),
      );
      element.style.setProperty('--progress', String(progress));
      setIndex(Math.min(count - 1, Math.floor(progress * count)));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [count]);
  return { ref, index };
}
