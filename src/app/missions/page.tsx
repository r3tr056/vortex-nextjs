import type { Metadata } from 'next';
import Link from 'next/link';
import { Beat, Rail, Run } from '@/components/stage/Run';
import Scene from '@/components/stage/Scene';
import { product } from '@/content/products';
import { requestHref, requests } from '@/content/requests';
import { MISSIONS as B } from '@/stage/beats';

export const metadata: Metadata = {
  title: 'Missions',
  description: 'Surveillance, survey and mapping, and civil and disaster work with Vortex platforms.',
};

const missions = [
  { id: 'survey', name: 'Survey', at: 1.1, a: 0.7, b: 1.55, title: 'Map the ground.', text: 'Two Rangers divide the area. The map appears behind them.', platforms: ['ranger', 'shockwave'] },
  { id: 'surveillance', name: 'Surveillance', at: 2.15, a: 1.8, b: 2.6, title: 'Keep watch.', text: 'Sentinel holds its circle and keeps the camera on the scene.', platforms: ['sentinel', 'shockwave'] },
  { id: 'civil', name: 'Search', at: 3.3, a: 2.85, b: 3.8, title: 'Find people.', text: 'After a flood, a group can look where a team cannot go quickly.', platforms: ['stryker', 'sentinel'] },
  { id: 'supply', name: 'Supply', at: 4.75, a: 4.25, b: 5.2, title: 'Bring supplies.', text: 'The road is closed. Atlas flies the load to the village and lands.', platforms: ['atlas'] },
];
const edges = [0, 1.7, 2.65, 3.85, B.END + 1];

export default function MissionsPage() {
  return (
    <Scene name="missions" tone="paper">
      <Run
        from={0}
        to={B.END}
        marks={missions.map((m) => [m.id, m.at])}
        rail={<Rail label="Missions" items={missions.map((m, i) => ({ name: m.name, href: `#${m.id}`, p: edges[i], q: edges[i + 1] }))} />}
      >
        <Beat a={0} b={0.4} look="wide">
          <h1>Every flight on one table.</h1>
          <p>FlightCloud plans each mission on a model of the ground.</p>
        </Beat>
        {missions.map((m) => (
          <Beat key={m.id} a={m.a} b={m.b} look="right">
            <h2>{m.title}</h2>
            <p>{m.text}</p>
            <div className="vx-act">
              {m.platforms.map((slug) => (
                <Link key={slug} href={`/systems/${slug}`} className="vx-btn line">{product(slug)?.name}</Link>
              ))}
            </div>
          </Beat>
        ))}
        <Beat a={5.65} b={B.END} stay>
          <h2>What is your mission?</h2>
          <p>{requests.briefing.text}</p>
          <div className="vx-act">
            <Link href={requestHref('briefing')} className="vx-btn">{requests.briefing.label}</Link>
            <Link href="/autonomy/flightcloud" className="vx-btn line">See FlightCloud</Link>
          </div>
        </Beat>
      </Run>
    </Scene>
  );
}
