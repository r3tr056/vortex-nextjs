import type { CSSProperties, ReactNode } from 'react';

type RunProps = {
  /** The time of the scene at the start and at the end of this part. */
  from: number;
  to: number;
  /** Places for links: id and time. */
  marks?: [string, number][];
  rail?: ReactNode;
  children: ReactNode;
};

/** A tall part of the page. The 3D picture stays, and the scroll position moves the time. */
export function Run({ from, to, marks = [], rail, children }: RunProps) {
  return (
    <section className="vx-run" data-run data-from={from} data-to={to} style={{ '--beats': (to - from).toFixed(3) } as CSSProperties}>
      {marks.map(([id, t]) => (
        <span key={id} id={id} className="vx-mark" style={{ '--at': ((t - from) / (to - from)).toFixed(5) } as CSSProperties} />
      ))}
      <div className="vx-pin">
        {children}
        {rail}
      </div>
    </section>
  );
}

type BeatProps = {
  /** The text shows from time a to time b. */
  a: number;
  b: number;
  /** The text stays at the end of the run. */
  stay?: boolean;
  look?: string;
  children: ReactNode;
};

export function Beat({ a, b, stay, look = '', children }: BeatProps) {
  return (
    <div className={`vx-beat ${look}`} data-a={a} data-b={b} data-stay={stay ? '' : undefined}>
      {children}
    </div>
  );
}

/** The line at the bottom: the parts of the scene, with the progress of each part. */
export function Rail({ label, items }: { label: string; items: { name: string; href: string; p: number; q: number; current?: boolean }[] }) {
  return (
    <nav className="vx-rail" aria-label={label} style={{ '--n': items.length } as CSSProperties}>
      {items.map((i) => (
        <a key={i.name} href={i.href} data-p={i.p} data-q={i.q} aria-current={i.current ? 'page' : undefined}>
          {i.name}
        </a>
      ))}
    </nav>
  );
}

/** Normal page content on a solid ground. It covers the 3D picture. */
export function Block({ tone = 'paper', id, children }: { tone?: 'paper' | 'night'; id?: string; children: ReactNode }) {
  return (
    <section className="vx-block" data-block={tone} id={id}>
      {children}
    </section>
  );
}
