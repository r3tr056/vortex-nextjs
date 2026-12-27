import type { Metadata } from 'next';
import Link from 'next/link';
import Call from '@/components/site/Call';
import Functions from '@/components/site/Functions';
import { Beat, Rail, Run } from '@/components/stage/Run';
import Scene from '@/components/stage/Scene';
import { requestHref, requests } from '@/content/requests';
import { SIGHT as B } from '@/stage/beats';

export const metadata: Metadata = {
  title: 'Physical AI · Onboard models',
  description: 'AI models that run on the platform and find and follow objects in the video, also without a network.',
};

const functions = [
  { title: 'Detection', text: 'Finds people and vehicles in the video, on the platform.' },
  { title: 'Tracking', text: 'Keeps the same object across frames when the view changes.' },
  { title: 'Navigation aid', text: 'Uses the camera to estimate movement when the satellite position is weak.' },
  { title: 'No network necessary', text: 'The models run on the onboard computer. A link is necessary only to see the results.' },
  { title: 'Search and rescue', text: 'Marks a possible person for the rescue team, who make the decision.' },
  { title: 'Survey', text: 'Counts and locates objects for inspection and mapping reports.' },
];
const parts = [
  { name: 'Detection', href: '#detection', p: 0, q: B.FOLLOW - 0.15 },
  { name: 'Tracking', href: '#tracking', p: B.FOLLOW - 0.15, q: B.ALONE - 0.2 },
  { name: 'No network', href: '#no-network', p: B.ALONE - 0.2, q: B.MOVE - 0.2 },
  { name: 'Navigation aid', href: '#navigation', p: B.MOVE - 0.2, q: B.END + 1 },
];

export default function OnboardAiPage() {
  return (
    <Scene name="sight" tone="night">
      <Run from={0} to={B.END} marks={[['detection', B.FIND + 0.4], ['tracking', B.FOLLOW + 0.4], ['no-network', B.ALONE + 0.5], ['navigation', B.MOVE + 0.5]]} rail={<Rail label="Parts of this page" items={parts} />}>
        <Beat a={0} b={0.72}>
          <h1>Physical AI</h1>
          <p>The window shows the camera picture. Around it is what the models on the platform know.</p>
          <span className="vx-tag">In integration</span>
        </Beat>
        <Beat a={B.FIND + 0.05} b={B.FOLLOW - 0.15}>
          <h2>It finds.</h2>
          <p>{functions[0].text} A person in the rescue team makes the decision.</p>
        </Beat>
        <Beat a={B.FOLLOW + 0.1} b={B.ALONE - 0.25}>
          <h2>It follows.</h2>
          <p>The view changes. Each object keeps its number.</p>
        </Beat>
        <Beat a={B.ALONE + 0.05} b={B.MOVE - 0.2}>
          <h2>It works alone.</h2>
          <p>{functions[3].text}</p>
        </Beat>
        <Beat a={B.MOVE + 0.1} b={B.END} stay>
          <h2>It knows its own path.</h2>
          <p>{functions[2].text}</p>
          <div className="vx-act">
            <Link href={requestHref('paper')} className="vx-btn">{requests.paper.label}</Link>
          </div>
        </Beat>
      </Run>
      <Functions heading="Think on board." note="The onboard AI is in integration. Request the white paper for the current results." functions={functions} other={{ href: '/autonomy/flightcloud', label: 'See FlightCloud' }} />
      <Call kind="paper" title="Read the white paper." tone="night" />
    </Scene>
  );
}
