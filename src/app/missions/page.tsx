import type { Metadata } from 'next';
import Link from 'next/link';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import Briefing from '@/components/site/Briefing';
import Chapter from '@/components/site/Chapter';
import type { Time } from '@/components/site/Scene';
import { product } from '@/content/products';
import { slot } from '@/lib/media';

export const metadata: Metadata = {
  title: 'Missions',
  description: 'Surveillance, survey and mapping, and civil and disaster work with Vortex platforms.',
};

const missions: { id: string; image: string; time: Time; label: string; title: string; text: string; platforms: string[] }[] = [
  {
    id: 'surveillance',
    image: 'k3',
    time: 'day',
    label: 'Mission 01 · Surveillance',
    title: 'Keep watch.',
    text: 'Hold a position over a road, a perimeter or a valley and send a steady picture to the ground team.',
    platforms: ['sentinel', 'shockwave'],
  },
  {
    id: 'survey',
    image: 'k1',
    time: 'dawn',
    label: 'Mission 02 · Survey and mapping',
    title: 'Map the ground.',
    text: 'Fly planned routes for maps, inspection and records of how a site changes.',
    platforms: ['ranger', 'shockwave'],
  },
  {
    id: 'civil',
    image: 'k7',
    time: 'night',
    label: 'Mission 03 · Civil and disaster',
    title: 'Reach people.',
    text: 'Search a flooded river bed, look at a damaged road and take relief loads where vehicles cannot go.',
    platforms: ['sentinel', 'stryker', 'atlas'],
  },
];

export default function MissionsPage() {
  return (
    <>
      <Nav />
      <main id="main" className="vx">
        {missions.map((m, i) => (
          <div key={m.id} id={m.id}>
            <Chapter heading={i === 0 ? 'h1' : 'h2'} media={slot(m.image)} time={m.time} label={m.label} title={m.title} text={m.text}>
              <div className="vx-actions">
                {m.platforms.map((slug) => (
                  <Link key={slug} href={`/systems/${slug}`} className="vx-btn">
                    {product(slug)?.name} <span aria-hidden="true">→</span>
                  </Link>
                ))}
              </div>
            </Chapter>
          </div>
        ))}
        <Briefing title="Tell us your mission." />
      </main>
      <Footer />
    </>
  );
}
