'use client';

import { animate } from 'motion';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { product } from '@/content/products';

const EASE = [0.76, 0, 0.24, 1] as const;
const COVER = 0.42; // seconds for the curtain to cover the page
const LIFT = 0.55; // seconds for the curtain to leave
const WAIT_LIMIT = 5000; // ms: the curtain never stays longer than this

// The name of the page that the visitor goes to, and the part of the page when the link has a hash.
const pageNames: Record<string, string> = {
  '/': 'Home',
  '/systems': 'Platforms',
  '/autonomy': 'Autonomy',
  '/autonomy/flightcloud': 'FlightCloud',
  '/autonomy/onboard-ai': 'Physical AI',
  '/missions': 'Missions',
  '/company': 'Company',
  '/partner': 'Partners and investors',
  '/ar': 'AR experience',
};
const partNames: Record<string, string> = {
  'contact-form': 'Contact form',
  specifications: 'Specifications',
  investors: 'Investors',
  partners: 'Technology partners',
  procurement: 'How to buy',
  careers: 'Careers',
  platforms: 'Platforms',
  surveillance: 'Surveillance',
  survey: 'Survey and mapping',
  civil: 'Civil and disaster',
};

function destination(path: string, hash: string): { part: string; page: string } {
  const slug = path.match(/^\/systems\/([^/]+)$/)?.[1];
  const page = (slug && product(slug)?.name) || pageNames[path] || 'Next page';
  const id = decodeURIComponent(hash.replace('#', ''));
  const part = id ? (partNames[id] ?? id.replace(/-/g, ' ')) : '';
  return { page, part };
}

// Page transitions with Motion.
// 1. A click on an internal link starts the curtain. It covers the old page.
// 2. The router loads the new page behind the curtain.
// 3. The scroll goes to the top, or to the element of the link hash (for example #contact-form).
// 4. The curtain lifts, and the content of the page rises into place.
// The scroll jump is always behind the curtain, so the visitor lands on the right content.
export default function PageTransition() {
  const curtain = useRef<HTMLDivElement>(null);
  const kicker = useRef<HTMLSpanElement>(null);
  const title = useRef<HTMLElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const pending = useRef<{ path: string; hash: string } | null>(null);
  const timer = useRef<number>(0);
  const pathname = usePathname();
  const router = useRouter();

  // The new page is here: place the scroll, lift the curtain, show the content.
  useEffect(() => {
    const bar = curtain.current;
    if (!bar) return;
    const target = pending.current;
    const hash = target?.hash ?? window.location.hash;

    const place = () => {
      const element = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
      if (element) {
        const offset = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--vx-nav')) || 64;
        window.scrollTo({ top: element.getBoundingClientRect().top + window.scrollY - offset, behavior: 'instant' });
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    };

    const reveal = () => {
      const main = document.getElementById('main');
      if (main) animate(main, { opacity: [0, 1], transform: ['translateY(28px)', 'translateY(0px)'] }, { duration: 0.7, ease: [0.22, 1, 0.36, 1] }).then(() => {
        main.style.transform = '';
        main.style.opacity = '';
      });
    };

    if (target && target.path === pathname) {
      window.clearTimeout(timer.current);
      pending.current = null;
      // Wait two frames: the new page must be in the document before the scroll is placed.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          place();
          animate(bar, { transform: ['translateY(0%)', 'translateY(-100%)'] }, { duration: LIFT, ease: EASE }).then(() => {
            bar.style.transform = 'translateY(100%)';
          });
          if (text.current) animate(text.current, { opacity: [1, 0] }, { duration: 0.25 });
          reveal();
        }),
      );
    } else if (!target) {
      // The back and forward buttons, or the first load: no curtain, only the content rises.
      reveal();
    }
  }, [pathname]);

  // Start the curtain when the visitor selects an internal link.
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      // The same page (a hash or a query change): the browser scrolls, no curtain.
      if (url.pathname === window.location.pathname) return;
      // Files and API addresses are not pages.
      if (/\.[a-z0-9]{2,5}$/i.test(url.pathname) || url.pathname.startsWith('/api/')) return;
      if (reduce.matches || !curtain.current) return;

      event.preventDefault();
      event.stopPropagation();
      const bar = curtain.current;
      pending.current = { path: url.pathname, hash: url.hash };
      const where = destination(url.pathname, url.hash);
      if (kicker.current) kicker.current.textContent = where.part ? `Going to · ${where.part}` : 'Going to';
      if (title.current) title.current.textContent = where.page;
      if (text.current) animate(text.current, { opacity: [0, 1], transform: ['translateY(24px)', 'translateY(0px)'] }, { duration: 0.45, delay: 0.14, ease: [0.22, 1, 0.36, 1] });
      document.documentElement.classList.add('vx-leaving');
      animate(bar, { transform: ['translateY(100%)', 'translateY(0%)'] }, { duration: COVER, ease: EASE }).then(() => {
        router.push(url.pathname + url.search + url.hash, { scroll: false });
      });
      // A slow or failed load must not trap the visitor behind the curtain.
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        pending.current = null;
        animate(bar, { transform: ['translateY(0%)', 'translateY(-100%)'] }, { duration: LIFT, ease: EASE }).then(() => {
          bar.style.transform = 'translateY(100%)';
        });
      }, WAIT_LIMIT);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [router]);

  useEffect(() => {
    document.documentElement.classList.remove('vx-leaving');
  }, [pathname]);

  return (
    <div ref={curtain} className="vx-curtain" aria-hidden="true">
      <div ref={text} className="vx-curtain-text">
        <span ref={kicker} className="vx-label">Going to</span>
        <strong ref={title}>&nbsp;</strong>
      </div>
    </div>
  );
}
