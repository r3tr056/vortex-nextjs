import Link from 'next/link';

/** Large lines that go to other pages. */
export default function Ways({ items }: { items: { href: string; title: string; text: string; status?: string }[] }) {
  return (
    <div className="vx-ways">
      {items.map((w) => (
        <Link key={w.href} href={w.href} className="vx-way">
          <strong>{w.title}</strong>
          <p>
            {w.text}
            {w.status && ` Status: ${w.status}.`}
          </p>
          <svg viewBox="0 0 38 26" width="38" height="26" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M0 13h35M24 2l11 11-11 11" />
          </svg>
        </Link>
      ))}
    </div>
  );
}
