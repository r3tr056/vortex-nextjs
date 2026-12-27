import type { Metadata } from 'next';
import Link from 'next/link';
import Call from '@/components/site/Call';
import Ways from '@/components/site/Ways';
import { Beat, Block, Run } from '@/components/stage/Run';
import Scene from '@/components/stage/Scene';
import { COMPANY as B } from '@/stage/beats';

export const metadata: Metadata = {
  title: 'Company',
  description: 'Vortex Autonomous Systems builds Physical AI, command software and unmanned platforms in India.',
};

// The three parts of one system.
const system = [
  { href: '/autonomy/onboard-ai', title: 'Physical AI', text: 'Models that run on the platform. They find and follow objects in the video.' },
  { href: '/autonomy/flightcloud', title: 'FlightCloud', text: 'Command software. It plans missions and manages the fleet from one screen.' },
  { href: '/systems', title: 'Platforms', text: 'Ranger, Sentinel, Stryker, Shockwave and Atlas. Each one works with the same software.' },
];

const principles = [
  { title: 'Show the status', text: 'Each product and function has an honest development status. A plan is not a result.' },
  { title: 'Keep data in India', text: 'We design our ground software to keep mission data in India or on the platform.' },
  { title: 'Welcome the audit', text: 'We keep our records so that a customer can examine them.' },
  { title: 'Build for the operator', text: 'The person who flies the mission decides if the work is good.' },
];

const registrations = [
  { label: 'Company', value: 'Vortex Autonomous Systems Pvt. Ltd.' },
  { label: 'Location', value: 'Ghaziabad, Uttar Pradesh, India' },
  { label: 'Startup recognition', value: 'DPIIT recognised startup' },
  { label: 'Government marketplace', value: 'GeM registered vendor' },
  { label: 'Defence innovation', value: 'iDEX Open Challenge applicant' },
  { label: 'Technology readiness', value: 'TRL 6 for Ranger, Sentinel and Atlas. TRL 4 for Stryker and Shockwave.' },
];

const disciplines = [
  { title: 'Airframes and structures', text: 'Composite structures, arm and mount design, and flight testing of new airframes.' },
  { title: 'Flight control and electronics', text: 'Flight control software, avionics and the radio link.' },
  { title: 'AI and edge computing', text: 'Detection and tracking models that run on the onboard computer.' },
  { title: 'Ground software', text: 'FlightCloud: mission planning, live telemetry and fleet management.' },
  { title: 'Field operations', text: 'Test flights, customer demonstrations and support in the field.' },
];

// Add one entry for each founder or team lead. The section shows only when the list has entries.
const team: { name: string; role: string; text?: string }[] = [];

// Add one entry for each milestone. The section shows only when the list has entries.
const milestones: { date: string; text: string }[] = [];

export default function CompanyPage() {
  return (
    <Scene name="company" tone="paper">
      <Run from={0} to={B.END}>
        <Beat a={0} b={0.75} look="wide low">
          <h1>We make machines think.</h1>
          <p>We build the AI, the command software and the platforms as one system, designed and integrated in India.</p>
        </Beat>
        <Beat a={B.BUILD + 0.1} b={B.WHOLE - 0.2}>
          <h2>Each part has a place.</h2>
          <p>Unmanned systems must work in the field, with the operator and with the data.</p>
        </Beat>
        <Beat a={B.WHOLE} b={B.END} stay>
          <h2>One system, from the camera to the command screen.</h2>
          <p>We make the AI, the software and the platforms together, so that each part makes the others better.</p>
        </Beat>
      </Run>

      <Block>
        <Ways items={system} />
      </Block>

      <Block tone="night">
        <div className="vx-duo">
          <header>
            <h2>How we work.</h2>
            <p>These four rules control our work.</p>
          </header>
          <ul className="vx-list">
            {principles.map((p) => (
              <li key={p.title}>
                <h3>{p.title}</h3>
                <p>{p.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </Block>

      <Block>
        <div className="vx-duo">
          <header>
            <h2>Registrations.</h2>
            <p>
              We give the documents on request. <Link href="/partner#contact-form">Contact us.</Link>
            </p>
          </header>
          <dl className="vx-list">
            {registrations.map((r) => (
              <div key={r.label}>
                <dt>{r.label}</dt>
                <dd>{r.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {milestones.length > 0 && (
          <div className="vx-duo">
            <header>
              <h2>Milestones.</h2>
            </header>
            <dl className="vx-list">
              {milestones.map((m) => (
                <div key={m.date}>
                  <dt>{m.date}</dt>
                  <dd>{m.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {team.length > 0 && (
          <div className="vx-duo">
            <header>
              <h2>Who builds it.</h2>
            </header>
            <ul className="vx-list">
              {team.map((m) => (
                <li key={m.name}>
                  <div>
                    <h3>{m.name}</h3>
                    <p>{m.role}</p>
                  </div>
                  {m.text && <p>{m.text}</p>}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="vx-duo" id="careers">
          <header>
            <h2>Build with us.</h2>
            <p>We look for engineers who like to see their work fly. Send us your work, not only your résumé.</p>
            <div className="vx-act">
              <a href="mailto:info@vortexsystem.org?subject=Careers" className="vx-btn">Write to us</a>
            </div>
          </header>
          <ul className="vx-list">
            {disciplines.map((d) => (
              <li key={d.title}>
                <h3>{d.title}</h3>
                <p>{d.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </Block>
      <Call title="Talk to the engineers." tone="night" />
    </Scene>
  );
}
