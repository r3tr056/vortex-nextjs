import Link from 'next/link';
import { Beat, Rail, Run } from '@/components/stage/Run';
import Scene from '@/components/stage/Scene';
import { products } from '@/content/products';
import { requestHref, requests } from '@/content/requests';
import { HOME as B } from '@/stage/beats';

const parts = [
  { name: 'Machine sight', href: '#sight', p: 0, q: 2.95 },
  { name: 'The assembly', href: '#assembly', p: 2.95, q: B.NIGHT - 0.1 },
  { name: 'The swarm', href: '#swarm', p: B.NIGHT - 0.1, q: B.END + 1 },
];

export default function HomePage() {
  return (
    <Scene name="home" tone="night">
      <Run from={0} to={B.END} marks={[['sight', 0], ['assembly', B.BT[0]], ['swarm', 12.6], ['platforms', B.FAM + 0.3]]} rail={<Rail label="Parts of this page" items={parts} />}>
        <Beat a={0} b={0.95} look="wide">
          <h1>Making machines think.</h1>
          <p>Physical AI, command software and platforms. One system, designed and integrated in India.</p>
          <div className="vx-act">
            <Link href="/systems" className="vx-btn">See the platforms</Link>
            <Link href="/missions" className="vx-btn line">See the missions</Link>
          </div>
        </Beat>
        <Beat a={1.05} b={1.95}>
          <h2>First, it measures.</h2>
          <p>Each pulse of light gives a distance. Millions of distances make the ground.</p>
        </Beat>
        <Beat a={2.0} b={2.8}>
          <h2>Then it knows the place.</h2>
          <p>Points become slope, water and open ground. Each platform knows where it is.</p>
          <div className="vx-act">
            <Link href="/autonomy/onboard-ai" className="vx-btn line">See Physical AI</Link>
          </div>
        </Beat>
        {products.map((p, i) => (
          <Beat key={p.slug} a={B.BT[i] - 0.4} b={B.BT[i] + 0.5}>
            <h2>{p.name}</h2>
            <p>{p.summary}</p>
            <div className="vx-act">
              <Link href={`/systems/${p.slug}`} className="vx-btn">Look inside {p.name}</Link>
            </div>
          </Beat>
        ))}
        <Beat a={B.FAM - 0.1} b={B.NIGHT - 0.42} look="end">
          <h2>Five platforms. One system.</h2>
          <p>Each platform runs the Vortex models on board and connects to the FlightCloud command software.</p>
        </Beat>
        <Beat a={11.3} b={12.0}>
          <h2>One becomes many.</h2>
          <p>Night comes. The lights of the valley leave the ground.</p>
        </Beat>
        <Beat a={12.3} b={13.05}>
          <h2>They move as one.</h2>
          <p>Each light is a drone with its own place. Move the pointer, and the swarm makes way.</p>
        </Beat>
        <Beat a={13.4} b={14.1}>
          <h2>They hold a shape.</h2>
          <p>Thousands of lights draw one Ranger.</p>
        </Beat>
        <Beat a={14.45} b={15.1}>
          <h2>And they change it.</h2>
          <p>Ranger becomes Shockwave. This scene shows the idea at a larger scale than a real group.</p>
        </Beat>
        <Beat a={15.85} b={B.END} stay look="end">
          <h2>Talk to the engineers.</h2>
          <p>{requests.briefing.text}</p>
          <div className="vx-act">
            <Link href={requestHref('briefing')} className="vx-btn">{requests.briefing.label}</Link>
            <Link href="/company" className="vx-btn line">About the company</Link>
          </div>
        </Beat>
      </Run>
    </Scene>
  );
}
