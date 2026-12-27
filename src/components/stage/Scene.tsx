'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import type { Tone } from '@/content/scenes';
import { change, goFlat, loadStage, veil } from './engine';

const useClientLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect;

type Props = {
  /** The name of the scene in src/stage/stage.js. */
  name: string;
  /** The light of the first picture. */
  tone: Tone;
  /** The next platform: its data loads early. */
  next?: string;
  children: React.ReactNode;
};

/** The main part of a page. It puts the scene of the page on the stage. */
export default function Scene({ name, tone, next, children }: Props) {
  const root = useRef<HTMLElement>(null);

  useClientLayout(() => {
    document.documentElement.dataset.light = tone === 'paper' ? '1' : '0';
    document.documentElement.style.removeProperty('--ground');
  }, [name, tone]);

  useEffect(() => {
    let live = true;
    const viaNext = change.viaNext;
    change.viaNext = false;
    // The veil never stays longer than this, also when the data is slow.
    const limit = window.setTimeout(() => veil(false), 6000);
    loadStage()
      .then(async (stage) => {
        if (stage && live && root.current) await stage.show(root.current, name, viaNext);
        if (stage && live)
          window.setTimeout(async () => {
            if (live && next) await stage.prepare(next);
            if (live) stage.storeAll();
          }, 2500);
      })
      .catch(goFlat)
      .finally(() => {
        window.clearTimeout(limit);
        if (live) veil(false);
      });
    return () => {
      live = false;
      window.clearTimeout(limit);
      loadStage().then((stage) => stage?.leave());
    };
  }, [name, next]);

  return (
    <main id="main" ref={root} className="vx" data-tone={tone}>
      {children}
    </main>
  );
}
