'use client';

import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { kindForPath, requestHref, requests } from '@/content/requests';

const links = [
  { href: '/systems', label: 'Platforms' },
  { href: '/autonomy', label: 'Autonomy' },
  { href: '/missions', label: 'Missions' },
  { href: '/company', label: 'Company' },
  { href: '/partner', label: 'Partners' },
];

const EASE = [0.22, 1, 0.36, 1] as const;

export default function Nav() {
  const pathname = usePathname();
  const kind = kindForPath(pathname);
  // The menu and the hidden state belong to one page. A new page starts with the menu closed and the bar visible.
  const [ui, setUi] = useState({ path: pathname, open: false, hidden: false });
  const here = ui.path === pathname ? ui : { path: pathname, open: false, hidden: false };
  const open = here.open;
  const hidden = here.hidden;
  const setOpen = (value: boolean) => setUi({ ...here, open: value });
  const setHidden = (value: boolean) => setUi((old) => ({ ...(old.path === pathname ? old : { path: pathname, open: false, hidden: false }), hidden: value }));
  const { scrollY } = useScroll();

  // The bar leaves when the visitor scrolls down and comes back when the visitor scrolls up.
  useMotionValueEvent(scrollY, 'change', (latest) => {
    const previous = scrollY.getPrevious() ?? 0;
    if (open) return;
    setHidden(latest > previous && latest > 240);
  });

  useEffect(() => {
    document.body.classList.toggle('menu-open', open);
    return () => document.body.classList.remove('menu-open');
  }, [open]);

  const current = (href: string) => pathname.startsWith(href);
  const close = () => setOpen(false);

  return (
    <>
      <motion.nav
        className="vx-nav"
        aria-label="Primary"
        initial={{ y: '-100%' }}
        animate={{ y: hidden ? '-100%' : '0%' }}
        transition={{ duration: 0.45, ease: EASE }}
      >
        <Link href="/" className="vx-nav-logo" onClick={close}>
          <Image src="/media/brand/logo.png" alt="Vortex Autonomous Systems, home" width={261} height={68} priority />
        </Link>
        <ul className="vx-nav-links">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} aria-current={current(l.href) ? 'page' : undefined}>
                {l.label}
                {current(l.href) && <motion.span layoutId="nav-line" className="vx-nav-line" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              </Link>
            </li>
          ))}
        </ul>
        <Link href={requestHref(kind)} className="vx-btn is-lime">{requests[kind].label}</Link>
        <button type="button" className="vx-nav-toggle" aria-expanded={open} aria-controls="vx-menu" onClick={() => setOpen(!open)}>
          {open ? 'Close' : 'Menu'}
        </button>
      </motion.nav>
      <AnimatePresence>
        {open && (
          <motion.div
            id="vx-menu"
            className="vx-menu"
            initial={{ opacity: 0, y: -24 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE, staggerChildren: 0.06, delayChildren: 0.1 } }}
            exit={{ opacity: 0, y: -16, transition: { duration: 0.25 } }}
          >
            {[...links.map((l) => ({ href: l.href, label: l.label })), { href: requestHref(kind), label: requests[kind].label }].map((l) => (
              <motion.div key={l.href} variants={{ hidden: { opacity: 0, x: -24 }, shown: { opacity: 1, x: 0 } }} initial="hidden" animate="shown" transition={{ duration: 0.45, ease: EASE }}>
                <Link href={l.href} aria-current={current(l.href) ? 'page' : undefined} onClick={close}>{l.label}</Link>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
