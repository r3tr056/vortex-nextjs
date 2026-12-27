import type { Metadata } from 'next';
import Link from 'next/link';
import Call from '@/components/site/Call';
import Ways from '@/components/site/Ways';
import { Beat, Block, Rail, Run } from '@/components/stage/Run';
import Scene from '@/components/stage/Scene';
import { AUTONOMY as B } from '@/stage/beats';

export const metadata: Metadata = {
  title: 'Autonomy',
  description: 'Onboard AI, FlightCloud command software, flight control and radio from Vortex Autonomous Systems.',
};

const systems = [
  { status: 'In service', title: 'Flight control', text: 'Our flight control software has an open-source base and our own changes. It holds the platform stable, flies planned routes and records each flight.' },
  { status: 'In design', title: 'Mesh radio', text: 'A radio network that links platforms and ground stations, so that data can pass through more than one point.' },
  { status: 'In design', title: 'Antenna tracker', text: 'A ground antenna on a tripod that follows the platform and keeps the link strong at long distances.' },
];
const parts = [
  { name: 'On the platform', href: '#platform', p: 0, q: B.MESH - 0.2 },
  { name: 'Between the platforms', href: '#between', p: B.MESH - 0.2, q: B.GROUND - 0.2 },
  { name: 'On the ground', href: '#ground', p: B.GROUND - 0.2, q: B.END + 1 },
];

export default function AutonomyPage() {
  return (
    <Scene name="autonomy" tone="night">
      <Run from={0} to={B.END} marks={[['platform', B.BOARD + 0.4], ['between', B.MESH + 0.5], ['ground', B.GROUND + 0.4]]} rail={<Rail label="Parts of this page" items={parts} />}>
        <Beat a={0} b={0.75} look="wide">
          <h1>One mind for the fleet.</h1>
          <p>Software on the platform and software on the ground, built to work together.</p>
        </Beat>
        <Beat a={B.BOARD} b={B.MESH - 0.2}>
          <h2>It thinks on the platform.</h2>
          <p>The computer and the camera work together in the nose. The models find and follow objects, also without a network.</p>
          <div className="vx-act">
            <Link href="/autonomy/onboard-ai" className="vx-btn">See Physical AI</Link>
          </div>
        </Beat>
        <Beat a={B.MESH + 0.1} b={B.GROUND - 0.15}>
          <h2>It talks across the group.</h2>
          <p>{systems[1].text}</p>
          <span className="vx-tag">In design</span>
        </Beat>
        <Beat a={B.GROUND + 0.1} b={B.END} stay>
          <h2>It reports to one screen.</h2>
          <p>FlightCloud plans the missions, shows live telemetry and manages the fleet.</p>
          <div className="vx-act">
            <Link href="/autonomy/flightcloud" className="vx-btn">See FlightCloud</Link>
          </div>
        </Beat>
      </Run>
      <Block>
        <Ways
          items={[
            { href: '/autonomy/onboard-ai', title: 'Physical AI', text: 'Models on the platform find and follow objects in the video.', status: 'in integration' },
            { href: '/autonomy/flightcloud', title: 'FlightCloud', text: 'Command software to plan missions and manage the fleet.', status: 'in development' },
          ]}
        />
        <div className="vx-duo" style={{ marginTop: 'clamp(80px, 10vw, 160px)' }}>
          <header>
            <h2>Below the software.</h2>
            <p>The status shows how far each part is.</p>
          </header>
          <ul className="vx-list">
            {systems.map((s) => (
              <li key={s.title}>
                <div>
                  <h3>{s.title}</h3>
                  <span className="vx-tag">{s.status}</span>
                </div>
                <p>{s.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </Block>
      <Call kind="paper" title="Read the white paper." tone="night" />
    </Scene>
  );
}
