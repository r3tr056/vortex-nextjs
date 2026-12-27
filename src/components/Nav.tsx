'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { kindForPath, requestHref, requests } from '@/content/requests';

const links = [
  { href: '/systems', label: 'Platforms' },
  { href: '/autonomy', label: 'Autonomy' },
  { href: '/missions', label: 'Missions' },
  { href: '/company', label: 'Company' },
  { href: '/partner', label: 'Partners' },
];

export default function Nav() {
  const pathname = usePathname();
  const kind = kindForPath(pathname);
  // The open menu belongs to one page. A new page starts with the menu closed.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const menu = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const old = html.dataset.nav;
    html.dataset.nav = 'night';
    document.body.classList.add('menu-open');
    menu.current?.querySelector('a')?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpenOn(null);
      toggle.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      if (old) html.dataset.nav = old;
      document.body.classList.remove('menu-open');
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (pathname.startsWith('/ar')) return null;
  const current = (href: string) => (pathname.startsWith(href) ? 'page' : undefined);
  const close = () => setOpenOn(null);

  return (
    <>
      <nav className="vx-nav" aria-label="Primary">
        <Link href="/" className="vx-logo" onClick={close}>
          <Image src="/media/brand/logo.png" alt="Vortex Autonomous Systems, home" width={261} height={68} priority />
          <Image src="/media/brand/logo-ink.png" alt="" width={261} height={68} priority />
        </Link>
        <ul>
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} aria-current={current(l.href)}>
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <Link href={requestHref(kind)} className="vx-btn">
          {requests[kind].label}
        </Link>
        <button ref={toggle} type="button" className="vx-toggle" aria-expanded={open} aria-controls="vx-menu" onClick={() => setOpenOn(open ? null : pathname)}>
          {open ? 'Close' : 'Menu'}
        </button>
      </nav>
      {open && (
        <div id="vx-menu" className="vx-menu" ref={menu}>
          {links.map((l) => (
            <Link key={l.href} href={l.href} aria-current={current(l.href)} onClick={close}>
              {l.label}
            </Link>
          ))}
          <Link href={requestHref(kind)} className="vx-btn" onClick={close}>
            {requests[kind].label}
          </Link>
        </div>
      )}
    </>
  );
}
