'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { products } from '@/content/products';

const company = [
  { href: '/autonomy', label: 'Autonomy' },
  { href: '/autonomy/onboard-ai', label: 'Physical AI' },
  { href: '/autonomy/flightcloud', label: 'FlightCloud' },
  { href: '/missions', label: 'Missions' },
  { href: '/company', label: 'Company' },
  { href: '/partner', label: 'Partners and investors' },
];

export default function Footer() {
  const pathname = usePathname();
  if (pathname.startsWith('/ar')) return null;
  return (
    <footer className="vx-foot" data-block="night">
      <div className="vx-foot-grid">
        <div>
          <Link href="/">
            <Image src="/media/brand/logo.png" alt="Vortex Autonomous Systems, home" width={261} height={68} />
          </Link>
          <p>DPIIT recognised startup, GeM registered vendor and iDEX Open Challenge applicant.</p>
        </div>
        <nav aria-label="Platforms">
          <h2>Platforms</h2>
          <ul>
            {products.map((p) => (
              <li key={p.slug}>
                <Link href={`/systems/${p.slug}`}>{p.name}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Company">
          <h2>Company</h2>
          <ul>
            {company.map((l) => (
              <li key={l.href}>
                <Link href={l.href}>{l.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <h2>Contact</h2>
          <ul>
            <li>
              <a href="mailto:info@vortexsystem.org">info@vortexsystem.org</a>
            </li>
            <li>Ghaziabad, Uttar Pradesh, India</li>
          </ul>
        </div>
      </div>
      <div className="vx-foot-base">
        <span>© 2026 Vortex Autonomous Systems Pvt. Ltd.</span>
        <span>Designed and integrated in India</span>
      </div>
    </footer>
  );
}
