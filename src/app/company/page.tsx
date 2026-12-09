import type { Metadata } from 'next';
import Link from 'next/link';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import Band from '@/components/site/Band';
import Briefing from '@/components/site/Briefing';
import Chapter from '@/components/site/Chapter';
import { slot } from '@/lib/media';

export const metadata: Metadata = {
  title: 'Company',
  description: 'Vortex Autonomous Systems builds Physical AI, command software and unmanned platforms in India.',
};

// The three parts of one system.
const system = [
  { href: '/autonomy/onboard-ai', label: 'Physical AI', text: 'Models that run on the platform. They find and follow objects in the video.' },
  { href: '/autonomy/flightcloud', label: 'FlightCloud', text: 'Command software. It plans missions and manages the fleet from one screen.' },
  { href: '/systems', label: 'Platforms', text: 'Ranger, Sentinel, Stryker, Shockwave and Atlas. Each one works with the same software.' },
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
    <>
      <Nav />
      <main id="main" className="vx">
        <Chapter
          heading="h1"
          media={slot('k4')}
          time="day"
          label="Company"
          title="We make machines think."
          text="We build the AI, the command software and the platforms as one system, designed and integrated in India."
        />

        <section className="vx-section vx-light">
          <div className="vx-head">
            <div>
              <span className="vx-label">Mission</span>
              <h2 className="vx-h2">One system, from the camera to the command screen.</h2>
            </div>
            <p className="vx-text">
              Unmanned systems must work in the field, with the operator and with the data. We make the AI, the software and the
              platforms together, so that each part makes the others better.
            </p>
          </div>
          <div className="vx-pillars">
            {system.map((s, i) => (
              <Link key={s.label} href={s.href}>
                <span className="vx-label">{String(i + 1).padStart(2, '0')}</span>
                <h3>{s.label}</h3>
                <p className="vx-text">{s.text}</p>
                <span className="vx-more" aria-hidden="true">→</span>
              </Link>
            ))}
          </div>
        </section>

        <Band id="company-facility" caption="Our workshop in Ghaziabad" />

        <section className="vx-section">
          <div className="vx-head">
            <div>
              <span className="vx-label">Principles</span>
              <h2 className="vx-h2">How we work.</h2>
            </div>
            <p className="vx-text">These four rules control our work.</p>
          </div>
          <ol className="vx-numbered">
            {principles.map((p, i) => (
              <li key={p.title}>
                <span className="vx-label">{String(i + 1).padStart(2, '0')}</span>
                <h3>{p.title}</h3>
                <p className="vx-text">{p.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="vx-section vx-light">
          <div className="vx-head">
            <div>
              <span className="vx-label">Records</span>
              <h2 className="vx-h2">Registrations.</h2>
            </div>
            <p className="vx-text">
              We give the documents on request. <Link href="/partner#contact-form">Contact us.</Link>
            </p>
          </div>
          <dl className="vx-facts">
            {registrations.map((r) => (
              <div key={r.label}>
                <dt className="vx-label">{r.label}</dt>
                <dd>{r.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <Band id="company-field" caption="Field testing" />

        {milestones.length > 0 && (
          <section className="vx-section">
            <div className="vx-head">
              <div>
                <span className="vx-label">History</span>
                <h2 className="vx-h2">Milestones.</h2>
              </div>
            </div>
            <ol className="vx-timeline">
              {milestones.map((m) => (
                <li key={m.date}>
                  <span className="vx-label">{m.date}</span>
                  <p className="vx-text">{m.text}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {team.length > 0 && (
          <section className="vx-section vx-light">
            <div className="vx-head">
              <div>
                <span className="vx-label">Team</span>
                <h2 className="vx-h2">Who builds it.</h2>
              </div>
            </div>
            <div className="vx-cards">
              {team.map((m) => (
                <article key={m.name}>
                  <h3>{m.name}</h3>
                  <span className="vx-label">{m.role}</span>
                  {m.text && <p className="vx-text">{m.text}</p>}
                </article>
              ))}
            </div>
          </section>
        )}

        <section className="vx-section" id="careers" style={{ scrollMarginTop: 'var(--vx-nav)' }}>
          <div className="vx-head">
            <div>
              <span className="vx-label">Careers</span>
              <h2 className="vx-h2">Build with us.</h2>
            </div>
            <div>
              <p className="vx-text">
                We look for engineers who like to see their work fly. Send us your work, not only your résumé.
              </p>
              <div className="vx-actions">
                <a href="mailto:info@vortexsystem.org?subject=Careers" className="vx-btn is-lime">Write to us <span aria-hidden="true">→</span></a>
              </div>
            </div>
          </div>
          <ul className="vx-chips">
            {disciplines.map((d) => (
              <li key={d.title}>
                <h3>{d.title}</h3>
                <p className="vx-text">{d.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <Briefing />
      </main>
      <Footer />
    </>
  );
}
