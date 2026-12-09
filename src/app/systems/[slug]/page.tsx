/* eslint-disable @next/next/no-img-element */
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import Briefing from '@/components/site/Briefing';
import Chapter from '@/components/site/Chapter';
import ProductStory, { type Step } from '@/components/site/ProductStory';
import { requestHref, requests } from '@/content/requests';
import { keyNumbers, product, products, shared, type Product } from '@/content/products';
import { slot, turn } from '@/lib/media';

type Params = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => products.map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = product((await params).slug);
  return p ? { title: `${p.name} · ${p.type}`, description: p.summary } : {};
}

const fileExists = (url: string) => existsSync(path.join(process.cwd(), 'public', url));

// One wireframe and one real-look picture for the story. A missing file is not used.
function stillFor(p: Product) {
  const real = p.art ?? `/media/cad/${p.slug}.webp`;
  return { wire: `/media/cad/${p.slug}-lines.webp`, real: fileExists(real) ? real : undefined };
}

function stepsFor(p: Product): Step[] {
  return [
    ...p.strengths.map((s) => ({ act: 'Features', ...s })),
    ...p.modes.map((m) => ({ act: p.slug === 'atlas' ? 'Loads' : p.slug === 'stryker' ? 'Layouts' : 'Modes', ...m, image: m.image && fileExists(m.image) ? m.image : undefined })),
  ];
}

// Frames of a layout change, if the CAD session made them: public/media/layout/<slug>/00.webp, 01.webp ...
function sequenceFor(slug: string): string[] {
  const dir = path.join(process.cwd(), 'public', 'media', 'layout', slug);
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith('.webp')).sort().map((f) => `/media/layout/${slug}/${f}`);
}

// The numbers in the scroll story. Stryker shows its three sizes.
function numbersFor(p: Product) {
  // The values of a platform with size columns are for the first size.
  const size = p.specTitle ? ` · ${p.specTitle}` : '';
  return keyNumbers.flatMap((label) => p.specs.filter((s) => s.label === label && s.value)).map((s) => ({ label: `${s.label}${size}`, value: s.short ?? s.value }));
}

export default async function ProductPage({ params }: Params) {
  const p = product((await params).slug);
  if (!p) notFound();
  const index = products.indexOf(p);
  const previous = products[(index + products.length - 1) % products.length];
  const next = products[(index + 1) % products.length];

  return (
    <>
      <Nav />
      <main id="main" className="vx">
        <Chapter studio={p.slug !== 'atlas'} also={slot(`${p.slug}-hero-b`).poster} heading="h1" media={slot(`${p.slug}-hero`)} time="day" craft={p.image} label={p.type} title={p.name} text={p.summary}>
          <div className="vx-actions">
            <Link href={requestHref('demo', p.name)} className="vx-btn is-lime">{requests.demo.label} <span aria-hidden="true">→</span></Link>
            <a href="#specifications" className="vx-btn">Specifications <span aria-hidden="true">↓</span></a>
          </div>
        </Chapter>

        <ProductStory name={p.name} ratio={p.drawing ?? '3 / 2'} parts={p.features} steps={stepsFor(p)} numbers={numbersFor(p)} still={stillFor(p)} turn={turn(p.slug)} sequence={sequenceFor(p.slug)} />

        <div className="vx-light">
          <section className="vx-section" id="specifications" style={{ scrollMarginTop: 'var(--vx-nav)' }}>
            <div className="vx-head">
              <div>
                <span className="vx-label">Data</span>
                <h2 className="vx-h2">Specifications.</h2>
              </div>
            </div>
            <div className="vx-sheet">
              {p.drawing && (
                <figure className={p.art ? 'vx-drawing is-dark' : 'vx-drawing'} style={{ aspectRatio: p.drawing }}>
                  <img src={p.art ?? `/media/cad/${p.slug}-ink.webp`} alt={`${p.name} wireframe drawing`} loading="lazy" />
                </figure>
              )}
              <div>
                {p.specTitle && <span className="vx-label vx-sheet-title">{p.specTitle}</span>}
                <table className="vx-table">
                  <tbody>
                    {p.specs.filter((s) => s.value).map((s) => (
                      <tr key={s.label}>
                        <th scope="row">{s.label}</th>
                        <td>{s.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {p.specNote && (
                  <p className="vx-text vx-sheet-note">
                    {p.specNote} <Link href="/partner#contact-form">Contact us for the specifications.</Link>
                  </p>
                )}
              </div>
            </div>
            <div className="vx-shared">
              <span className="vx-label">On every platform</span>
              <ul>
                {shared.map((s) => (
                  <li key={s.title}>
                    <strong>{s.title}</strong>
                    <span className="vx-text">{s.text}</span>
                  </li>
                ))}
              </ul>
            </div>
            <nav className="vx-pager" aria-label="Other platforms">
              <Link href={`/systems/${previous.slug}`} className="vx-btn"><span aria-hidden="true">←</span> {previous.name}</Link>
              <Link href={`/systems/${next.slug}`} className="vx-btn">{next.name} <span aria-hidden="true">→</span></Link>
            </nav>
          </section>
        </div>

        <Briefing kind="demo" platform={p.name} title={`Evaluate ${p.name}.`} />
      </main>
      <Footer />
    </>
  );
}
