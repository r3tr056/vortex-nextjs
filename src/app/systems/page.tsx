/* eslint-disable @next/next/no-img-element */
import type { Metadata } from 'next';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import Briefing from '@/components/site/Briefing';
import PlatformTiles from '@/components/site/PlatformTiles';
import { products } from '@/content/products';

export const metadata: Metadata = {
  title: 'Platforms',
  description: 'Ranger, Sentinel, Stryker, Shockwave and Atlas: unmanned platforms from Vortex Autonomous Systems.',
};

export default function PlatformsPage() {
  return (
    <>
      <Nav />
      <main id="main" className="vx" style={{ paddingTop: 'var(--vx-nav)' }}>
        <section className="vx-section vx-light">
          <div className="vx-head">
            <div>
              <span className="vx-label">Platforms</span>
              <h1 className="vx-h1">Five platforms.</h1>
            </div>
            <p className="vx-text">Select a platform to see its features and its specifications.</p>
          </div>
          <PlatformTiles />
          <table className="vx-table is-list" style={{ marginTop: 56 }}>
            <tbody>
              {products.map((p) => (
                <tr key={p.slug}>
                  <th scope="row">{p.name}</th>
                  <td className="vx-thumb">
                    {p.drawing && <img src={`/media/cad/${p.slug}-ink.webp`} alt="" loading="lazy" />}
                  </td>
                  <td>{p.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <Briefing kind="demo" title="See it fly." />
      </main>
      <Footer />
    </>
  );
}
