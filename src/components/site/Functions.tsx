import Link from 'next/link';
import { Block } from '@/components/stage/Run';

type Props = { heading: string; note: string; functions: { title: string; text: string }[]; other: { href: string; label: string } };

/** The full list of functions of one software product. */
export default function Functions({ heading, note, functions, other }: Props) {
  return (
    <Block>
      <div className="vx-duo">
        <header>
          <h2>{heading}</h2>
          <p>{note}</p>
          <div className="vx-act">
            <Link href={other.href} className="vx-btn line">{other.label}</Link>
          </div>
        </header>
        <ul className="vx-list">
          {functions.map((f) => (
            <li key={f.title}>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </Block>
  );
}
