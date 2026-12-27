import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Call from '@/components/site/Call';
import { Beat, Block, Rail, Run } from '@/components/stage/Run';
import Scene from '@/components/stage/Scene';
import { keyNumbers, product, products, shared, type Point, type Product } from '@/content/products';
import { requestHref, requests } from '@/content/requests';
import { storyFor } from '@/content/story';
import { PLATFORM as B } from '@/stage/beats';

type Params = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => products.map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = product((await params).slug);
  return p ? { title: `${p.name} · ${p.type}`, description: p.summary } : {};
}

const modeTitle: Record<string, string> = { stryker: 'Three layouts.', atlas: 'Three kinds of load.' };

/** A value such as "50 min": the unit is smaller than the number. */
function Value({ text }: { text: string }) {
  const m = text.match(/^(.*\d) (min|kg|km|m)$/);
  return m ? <>{m[1]} <small>{m[2]}</small></> : text;
}

function Specifications({ p }: { p: Product }) {
  const rows = p.specs.filter((s) => s.value);
  const big = keyNumbers.flatMap((label) => rows.filter((s) => s.label === label));
  const rest = rows.filter((s) => !(keyNumbers.includes(s.label) && (s.short ?? s.value) === s.value));
  return (
    <>
      <h2>{p.specTitle ? `${p.name}, ${p.specTitle}` : p.name}</h2>
      <dl className="vx-big">
        {big.map((s) => (
          <div key={s.label}>
            <dt>{s.label}</dt>
            <dd><Value text={s.short ?? s.value} /></dd>
          </div>
        ))}
      </dl>
      <dl className="vx-rows">
        {rest.map((s) => (
          <div key={s.label}>
            <dt>{s.label}</dt>
            <dd>{s.value}</dd>
          </div>
        ))}
      </dl>
      {p.specNote && <p className="note">{p.specNote}</p>}
    </>
  );
}

function List({ items }: { items: Point[] }) {
  return (
    <ul className="vx-list">
      {items.map((s) => (
        <li key={s.title}>
          <div>
            <h3>{s.title}</h3>
            {s.status && <span className="vx-tag">{s.status}</span>}
          </div>
          <p>{s.text}</p>
        </li>
      ))}
    </ul>
  );
}

export default async function PlatformPage({ params }: Params) {
  const p = product((await params).slug);
  if (!p) notFound();
  const next = products[(products.indexOf(p) + 1) % products.length];
  const rail = <Rail label="Platforms" items={products.map((q) => ({ name: q.name, href: `/systems/${q.slug}`, p: q === p ? 0 : 99, q: q === p ? B.END : 100, current: q === p }))} />;

  return (
    <Scene name={p.slug} tone="paper" next={next.slug}>
      <Run from={0} to={B.NEXT - 0.15} marks={[['specifications', B.SPEC + 0.4]]} rail={rail}>
        <Beat a={0} b={0.8} look="bar">
          <div>
            <h1 className="only-flat">{p.name}</h1>
            <p className="lede">{p.summary}</p>
          </div>
          <Image className="flat-art" src={`/media/site/${p.slug}.webp`} alt="" width={860} height={560} />
          <div className="vx-act">
            <Link href={requestHref('demo', p.name)} className="vx-btn">{requests.demo.label}</Link>
            <a href="#specifications" className="vx-btn line">Specifications</a>
          </div>
        </Beat>
        <Beat a={1.0} b={2.0}>
          <h2>{p.heading}</h2>
          <p>{p.intro}</p>
        </Beat>
        {storyFor(p.slug).map((s) => (
          <Beat key={s.a} a={s.a} b={s.b}>
            <h2>{s.title}</h2>
            <p>{s.text}</p>
            {s.status && <span className="vx-tag">{s.status}</span>}
          </Beat>
        ))}
        <Beat a={B.SPEC + 0.15} b={B.NEXT} stay look="spec">
          <Specifications p={p} />
        </Beat>
      </Run>

      <Block>
        <div className="vx-duo">
          <header>
            <h2>What it does.</h2>
            <p>{p.type}</p>
          </header>
          <List items={p.strengths} />
        </div>
        <div className="vx-duo">
          <header>
            <h2>{modeTitle[p.slug] ?? 'What it carries.'}</h2>
          </header>
          <List items={p.modes} />
        </div>
      </Block>
      <Block tone="night">
        <div className="vx-duo">
          <header>
            <h2>On every platform.</h2>
          </header>
          <List items={shared} />
        </div>
      </Block>
      <Call kind="demo" platform={p.name} title={`Evaluate ${p.name}.`} />

      <Run from={B.NEXT - 0.15} to={B.END}>
        <Beat a={B.NEXT + 0.35} b={B.END} stay look="bar">
          <p className="lede">{next.summary}</p>
          <div className="vx-act">
            <Link href={`/systems/${next.slug}`} className="vx-btn" data-next="">Continue to {next.name}</Link>
            <Link href="/systems" className="vx-btn line">All platforms</Link>
          </div>
        </Beat>
      </Run>
    </Scene>
  );
}
