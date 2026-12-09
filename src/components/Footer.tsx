import Image from 'next/image';
import Link from 'next/link';
import { products } from '@/content/products';

const company = [
  { href: '/company', label: 'Company' },
  { href: '/autonomy', label: 'Autonomy' },
  { href: '/missions', label: 'Missions' },
  { href: '/partner', label: 'Partners and investors' },
];

export default function Footer() {
  return (
    <footer className="vx-footer">
      <div className="vx-footer-grid">
        <div>
          <Link href="/">
            <Image src="/media/brand/logo.png" alt="Vortex Autonomous Systems, home" width={261} height={68} />
          </Link>
        </div>
        <nav aria-label="Platforms">
          <span className="vx-label">Platforms</span>
          <ul>
            {products.map((p) => (
              <li key={p.slug}>
                <Link href={`/systems/${p.slug}`}>{p.name}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Company">
          <span className="vx-label">Company</span>
          <ul>
            {company.map((l) => (
              <li key={l.href}>
                <Link href={l.href}>{l.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <span className="vx-label">Contact</span>
          <ul>
            <li><a href="mailto:info@vortexsystem.org">info@vortexsystem.org</a></li>
            <li>Ghaziabad, Uttar Pradesh, India</li>
          </ul>
        </div>
      </div>
      <div className="vx-footer-base vx-label">
        <span>© 2026 Vortex Autonomous Systems Pvt. Ltd.</span>
        <span>Designed and integrated in India</span>
      </div>
    </footer>
  );
}
