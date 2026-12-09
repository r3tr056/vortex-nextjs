'use client';

import { animate, hover, inView, press, scroll, stagger } from 'motion';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

// All scroll, hover and press effects of the site. They use Motion (https://motion.dev).
// The component finds the elements in the page after each route change, so that the pages stay plain server markup.
//
//   words      headings rise word by word
//   groups     the children of a grid or list rise one after the other (stagger)
//   singles    other blocks fade up when they come into view
//   parallax   pictures in a chapter or a band move slower than the page
//   hover      buttons fill, pictures zoom, arrows move (springs)
//   press      buttons, tiles and panels sink a little
//   progress   a line at the top of the page shows the scroll position

const EASE_OUT = [0.22, 1, 0.36, 1] as const;
const SPRING = { type: 'spring', stiffness: 260, damping: 26 } as const;

// Parts of the page that React changes while the visitor scrolls. Effects must not touch them.
const SKIP = '.vx-story, .vx-curtain, .vx-nav, .vx-menu, .vx-film-stage .vx-film-progress';

const wordTargets = '.vx-h1, .vx-h2';
const groupTargets = [
  '.vx-tiles',
  '.vx-cards',
  '.vx-numbered',
  '.vx-pillars',
  '.vx-audiences',
  '.vx-steps',
  '.vx-facts',
  '.vx-chips',
  '.vx-views',
  '.vx-shared ul',
  '.vx-split',
  '.vx-table tbody',
  '.vx-legend',
  '.vx-chapter-copy',
  '.vx-footer-grid',
];
const singleTargets = ['.vx-head', '.vx-sheet > *', '.vx-band', '.vx-contact-side', '.vx-contact-form', '.vx-pager', '.vx-actions:not(.vx-chapter-copy .vx-actions)'];

const skipped = (el: Element) => Boolean(el.closest(SKIP));

// Split a heading into words. Each word sits in a mask, so that it can rise from below.
function splitWords(el: HTMLElement): HTMLElement[] {
  const existing = el.querySelectorAll<HTMLElement>('.vx-word-in');
  if (existing.length) return [...existing];
  if (el.children.length) return [];
  const text = el.textContent ?? '';
  el.setAttribute('aria-label', text);
  el.textContent = '';
  const inner: HTMLElement[] = [];
  text.split(/(\s+)/).forEach((part) => {
    if (!part) return;
    if (/^\s+$/.test(part)) {
      el.appendChild(document.createTextNode(' '));
      return;
    }
    const mask = document.createElement('span');
    mask.className = 'vx-word';
    mask.setAttribute('aria-hidden', 'true');
    const word = document.createElement('span');
    word.className = 'vx-word-in';
    word.textContent = part;
    mask.appendChild(word);
    el.appendChild(mask);
    inner.push(word);
  });
  return inner;
}

const clear = (el: HTMLElement) => {
  el.style.removeProperty('opacity');
  el.style.removeProperty('transform');
};

export default function MotionEffects() {
  const bar = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const stops: (() => void)[] = [];
    const taken = new Set<Element>();
    const free = (el: Element) => !taken.has(el) && !skipped(el);

    // 1. Headings rise word by word.
    document.querySelectorAll<HTMLElement>(wordTargets).forEach((heading) => {
      if (!free(heading)) return;
      const words = splitWords(heading);
      if (!words.length) return;
      taken.add(heading);
      words.forEach((w) => (w.style.transform = 'translateY(115%)'));
      stops.push(
        inView(
          heading,
          () => {
            animate(words, { y: ['115%', '0%'] }, { duration: 0.85, delay: stagger(0.05), ease: EASE_OUT }).then(() =>
              words.forEach((w) => w.style.removeProperty('transform')),
            );
          },
          { amount: 0.5 },
        ),
      );
    });

    // 2. Groups: the children rise one after the other.
    document.querySelectorAll<HTMLElement>(groupTargets.join(',')).forEach((group) => {
      if (!free(group)) return;
      const items = [...group.children].filter((c): c is HTMLElement => c instanceof HTMLElement && !c.matches('script, style, .vx-word') && !c.querySelector(':scope > .vx-word'));
      // A heading that is already split moves by itself.
      const movable = items.filter((c) => !c.matches(wordTargets));
      if (!movable.length) return;
      taken.add(group);
      movable.forEach((c) => {
        taken.add(c);
        c.style.opacity = '0';
      });
      stops.push(
        inView(
          group,
          () => {
            animate(movable, { opacity: [0, 1], y: [28, 0] }, { duration: 0.75, delay: stagger(0.09), ease: EASE_OUT }).then(() => movable.forEach(clear));
          },
          { amount: 0.15 },
        ),
      );
    });

    // 3. Single blocks fade up.
    const singles = [...document.querySelectorAll<HTMLElement>(singleTargets.join(','))].filter(free);
    const textBlocks = [...document.querySelectorAll<HTMLElement>('.vx-text, .vx-label')].filter((el) => free(el) && ![...taken].some((t) => t.contains(el)));
    [...singles, ...textBlocks].forEach((el) => {
      if (taken.has(el) || [...taken].some((t) => t !== el && t.contains(el) && !singles.includes(t as HTMLElement))) return;
      taken.add(el);
      el.style.opacity = '0';
      stops.push(
        inView(
          el,
          () => {
            animate(el, { opacity: [0, 1], y: [22, 0] }, { duration: 0.7, ease: EASE_OUT }).then(() => clear(el));
          },
          { amount: 0.2 },
        ),
      );
    });

    // 4. Parallax: a picture moves slower than the page while its frame crosses the screen.
    document.querySelectorAll<HTMLElement>('.vx-chapter:not(.is-studio) .vx-media > img.vx-fill, .vx-band img').forEach((picture) => {
      const frame = picture.parentElement;
      if (!frame) return;
      stops.push(
        scroll(animate(picture, { y: ['-7%', '7%'], scale: [1.14, 1.14] }, { ease: 'linear' }), {
          target: frame,
          offset: ['start end', 'end start'],
        }),
      );
    });

    // 5. Hover: buttons fill from the left, pictures zoom, arrows move.
    stops.push(
      hover('.vx-btn', (button) => {
        const style = getComputedStyle(button);
        const from = style.color;
        const to = style.getPropertyValue('--hover-fg').trim() || from;
        const fill = animate(button, { '--fill': 1 } as never, { duration: 0.4, ease: EASE_OUT });
        const colour = animate(button, { color: to }, { duration: 0.2, delay: 0.1 });
        const lift = animate(button, { y: -2 }, SPRING);
        return () => {
          fill.stop();
          colour.stop();
          lift.stop();
          animate(button, { '--fill': 0 } as never, { duration: 0.3, ease: EASE_OUT });
          animate(button, { color: from }, { duration: 0.2 });
          animate(button, { y: 0 }, SPRING);
        };
      }),
    );
    stops.push(
      hover('a.vx-tile, a.vx-panel', (card) => {
        const picture = card.querySelector('img');
        if (picture) animate(picture, { scale: 1.06 }, { type: 'spring', stiffness: 140, damping: 22 });
        return () => {
          if (picture) animate(picture, { scale: 1 }, { type: 'spring', stiffness: 140, damping: 22 });
        };
      }),
    );
    stops.push(
      hover('.vx-pillars a', (card) => {
        const arrow = card.querySelector('.vx-more');
        const lift = animate(card, { y: -3 }, SPRING);
        if (arrow) animate(arrow, { x: 8 }, SPRING);
        return () => {
          lift.stop();
          animate(card, { y: 0 }, SPRING);
          if (arrow) animate(arrow, { x: 0 }, SPRING);
        };
      }),
    );
    stops.push(
      hover('.vx-audiences article, .vx-chips li, .vx-numbered li, .vx-facts div', (card) => {
        const lift = animate(card, { y: -4 }, SPRING);
        return () => {
          lift.stop();
          animate(card, { y: 0 }, SPRING);
        };
      }),
    );

    // Navigation links turn lime and rise a little.
    stops.push(
      hover('.vx-nav-links a', (link) => {
        const from = getComputedStyle(link).color;
        animate(link, { color: '#b8e043', y: -1 }, { duration: 0.2 });
        return () => animate(link, { color: from, y: 0 }, { duration: 0.25 });
      }),
    );

    // Form fields get a lime ring when the visitor focuses them.
    const ring = (event: FocusEvent, on: boolean) => {
      const field = event.target;
      if (!(field instanceof HTMLElement) || !field.matches('.vx-field input, .vx-field select, .vx-field textarea')) return;
      animate(field, { boxShadow: on ? '0 0 0 3px rgba(184, 224, 67, 1)' : '0 0 0 0px rgba(184, 224, 67, 0)' }, { duration: 0.25 });
    };
    const focusIn = (event: FocusEvent) => ring(event, true);
    const focusOut = (event: FocusEvent) => ring(event, false);
    document.addEventListener('focusin', focusIn);
    document.addEventListener('focusout', focusOut);
    stops.push(() => {
      document.removeEventListener('focusin', focusIn);
      document.removeEventListener('focusout', focusOut);
    });

    // 6. Press: elements sink a little while the visitor presses them.
    stops.push(
      press('.vx-btn, a.vx-tile, a.vx-panel, .vx-pillars a, .vx-pager a', (element) => {
        animate(element, { scale: 0.97 }, { type: 'spring', stiffness: 500, damping: 30 });
        return () => animate(element, { scale: 1 }, { type: 'spring', stiffness: 400, damping: 24 });
      }),
    );

    return () => stops.forEach((stop) => stop());
    // The effects start again after each route change.
  }, [pathname]);

  // A line at the top shows how far the visitor has scrolled.
  useEffect(() => {
    const line = bar.current;
    if (!line || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    return scroll(animate(line, { scaleX: [0, 1] }, { ease: 'linear' }));
  }, []);

  return <div ref={bar} className="vx-progress" aria-hidden="true" />;
}
