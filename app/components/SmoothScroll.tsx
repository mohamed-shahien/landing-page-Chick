'use client';

import Lenis from 'lenis';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

export default function SmoothScroll() {
  const pathname = usePathname();
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let scroll: Lenis | undefined;
    function configure() {
      scroll?.destroy();
      scroll = undefined;
      if (reduced.matches) return;
      scroll = new Lenis({
        autoRaf: true,
        lerp: 0.085,
        smoothWheel: true,
        syncTouch: false,
        anchors: pathname !== '/guide',
        prevent: (node) => node.matches('dialog, textarea, select, [data-lenis-prevent]'),
      });
    }
    configure();
    reduced.addEventListener('change', configure);
    return () => {
      reduced.removeEventListener('change', configure);
      scroll?.destroy();
    };
  }, [pathname]);
  return null;
}
