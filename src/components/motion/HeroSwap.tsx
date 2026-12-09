'use client';
/* eslint-disable @next/next/no-img-element */
import { animate } from 'motion';
import { useEffect, useRef } from 'react';

// A second hero picture that fades in and out over the first one. It runs for ever, with Motion.
export default function HeroSwap({ src }: { src: string }) {
  const image = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const el = image.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const loop = animate(el, { opacity: [0, 0, 1, 1, 0] }, { duration: 12, times: [0, 0.35, 0.5, 0.85, 1], ease: 'easeInOut', repeat: Infinity });
    return () => loop.stop();
  }, []);

  return <img ref={image} className="vx-fill vx-also" src={src} alt="" style={{ opacity: 0 }} />;
}
