'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { toneFor } from '@/content/scenes';
import { change, loadStage, stageOn, veil } from './engine';

const COVER = 340; // ms for the veil to cover the picture

/** The fixed layers of the 3D picture. They stay in the document when the page changes. */
export default function Stage() {
  const pathname = usePathname();
  const router = useRouter();
  const off = pathname.startsWith('/ar');

  // The navigation bar takes the light of the part below it.
  useEffect(() => {
    const html = document.documentElement;
    let waiting = 0;
    const sync = () => {
      waiting = 0;
      const block = [...document.querySelectorAll<HTMLElement>('[data-block]')].find((el) => {
        const box = el.getBoundingClientRect();
        return box.top <= 34 && box.bottom > 34;
      });
      html.dataset.nav = block ? block.dataset.block : html.dataset.light === '0' ? 'night' : 'paper';
      html.toggleAttribute('data-nav-solid', Boolean(block) || !stageOn());
    };
    const ask = () => {
      waiting ||= requestAnimationFrame(sync);
    };
    ask();
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    let stop: (() => void) | undefined;
    if (!off)
      loadStage().then((stage) => {
        stop = stage?.onLight((light: boolean) => {
          html.dataset.light = light ? '1' : '0';
          ask();
        });
      });
    return () => {
      cancelAnimationFrame(waiting);
      removeEventListener('scroll', ask);
      removeEventListener('resize', ask);
      stop?.();
    };
  }, [pathname, off]);

  // A link to another page: the veil covers the picture, and then the page changes.
  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      if (/\.[a-z0-9]{2,5}$/i.test(url.pathname) || url.pathname.startsWith('/api/') || url.pathname.startsWith('/ar')) return;
      if (!stageOn()) return;
      event.preventDefault();
      event.stopPropagation();
      const go = () => router.push(url.pathname + url.search + url.hash);
      change.viaNext = link.dataset.next !== undefined;
      if (change.viaNext || calm.matches) return go();
      document.documentElement.dataset.veil = toneFor(url.pathname);
      veil(true);
      window.setTimeout(go, COVER);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [router]);

  return (
    <div className="vx-stage" hidden={off} aria-hidden="true">
      <div id="vx-back" />
      <div id="vx-under" />
      <canvas id="vx-gl" />
      <div id="vx-fade" />
      <svg id="vx-lead" />
      <div id="vx-tags" />
      <div id="vx-veil" />
    </div>
  );
}
