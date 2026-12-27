import type { Metadata } from 'next';
import Link from 'next/link';
import Call from '@/components/site/Call';
import Functions from '@/components/site/Functions';
import { Beat, Rail, Run } from '@/components/stage/Run';
import Scene from '@/components/stage/Scene';
import { requestHref, requests } from '@/content/requests';
import { FLIGHTCLOUD as B } from '@/stage/beats';

export const metadata: Metadata = {
  title: 'FlightCloud · Command software',
  description: 'FlightCloud plans missions, shows live telemetry and manages a fleet of platforms.',
};

const functions = [
  { title: 'Fleet view', text: 'Position, status and live video of each platform.' },
  { title: 'Mission planner', text: 'Waypoint routes and area coverage that follow the terrain.' },
  { title: 'Results', text: 'Detections from the onboard AI and survey outputs in one place.' },
  { title: 'Airspace permission', text: 'Digital Sky (NPNT) permission checks before flight, and a store of flight records.' },
  { title: 'Data location', text: 'Designed to keep mission data on servers in India.' },
  { title: 'Interface', text: 'A programming interface to connect map and asset software.' },
];
const parts = [
  { name: 'Fleet', href: '#fleet', p: 0, q: B.PLAN - 0.2 },
  { name: 'Plan', href: '#plan', p: B.PLAN - 0.2, q: B.RESULT - 0.2 },
  { name: 'Results', href: '#results', p: B.RESULT - 0.2, q: B.SPACE - 0.2 },
  { name: 'Permission', href: '#permission', p: B.SPACE - 0.2, q: B.END + 1 },
];

export default function FlightCloudPage() {
  return (
    <Scene name="flightcloud" tone="night">
      <Run from={0} to={B.END} marks={[['fleet', B.FLEET + 0.4], ['plan', B.PLAN + 0.6], ['results', B.RESULT + 0.6], ['permission', B.SPACE + 0.5]]} rail={<Rail label="Parts of this page" items={parts} />}>
        <Beat a={0} b={0.7}>
          <h1>FlightCloud</h1>
          <p>Plan missions, see live telemetry and manage the fleet from one screen.</p>
          <span className="vx-tag">In development</span>
        </Beat>
        <Beat a={B.FLEET} b={B.PLAN - 0.2}>
          <h2>See every platform.</h2>
          <p>{functions[0].text}</p>
        </Beat>
        <Beat a={B.PLAN + 0.05} b={B.RESULT - 0.2}>
          <h2>Draw the plan on the ground.</h2>
          <p>{functions[1].text}</p>
        </Beat>
        <Beat a={B.RESULT + 0.05} b={B.SPACE - 0.2}>
          <h2>Watch the map appear.</h2>
          <p>{functions[2].text}</p>
        </Beat>
        <Beat a={B.SPACE + 0.1} b={B.END} stay>
          <h2>Stay in the permitted sky.</h2>
          <p>{functions[3].text}</p>
          <div className="vx-act">
            <Link href={requestHref('paper')} className="vx-btn">{requests.paper.label}</Link>
          </div>
        </Beat>
      </Run>
      <Functions heading="One screen." note="FlightCloud is in development. This list is the design scope, and the scene above is an illustration." functions={functions} other={{ href: '/autonomy/onboard-ai', label: 'See Physical AI' }} />
      <Call kind="paper" title="Read the white paper." tone="night" />
    </Scene>
  );
}
