import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import Briefing from '@/components/site/Briefing';
import Chapter from '@/components/site/Chapter';
import { slot } from '@/lib/media';

export const metadata: Metadata = {
  title: 'Autonomy',
  description: 'Onboard AI, FlightCloud command software, flight control and radio from Vortex Autonomous Systems.',
};

const software = [
  { href: '/autonomy/onboard-ai', image: 'auto-ai', status: 'In integration', title: 'Physical AI', text: 'Models on the platform find and follow objects in the video.' },
  { href: '/autonomy/flightcloud', image: 'auto-flightcloud', status: 'In development', title: 'FlightCloud', text: 'Command software to plan missions and manage the fleet.' },
];

const systems = [
  { status: 'In service', title: 'Flight control', text: 'Our flight control software has an open-source base and our own changes. It holds the platform stable, flies planned routes and records each flight.' },
  { status: 'In design', title: 'Mesh radio', text: 'A radio network that links platforms and ground stations, so that data can pass through more than one point.' },
  { status: 'In design', title: 'Antenna tracker', text: 'A ground antenna on a tripod that follows the platform and keeps the link strong at long distances.' },
];

export default function AutonomyPage() {
  return (
    <>
      <Nav />
      <main id="main" className="vx">
        <Chapter heading="h1" media={slot('k8')} time="night" label="Autonomy" title="One mind for the fleet." text="Software on the platform and software on the ground, built to work together." />

        <section className="vx-section">
          <div className="vx-split">
            {software.map((s) => {
              const photo = slot(s.image).poster;
              return (
                <Link key={s.href} href={s.href} className="vx-panel">
                  <figure>
                    {photo && <Image src={photo} alt="" fill sizes="(max-width: 980px) 100vw, 50vw" />}
                    <figcaption>Illustration</figcaption>
                  </figure>
                  <span className="vx-label">{s.status}</span>
                  <h2 className="vx-h3" style={{ marginBottom: 12 }}>{s.title} →</h2>
                  <p className="vx-text">{s.text}</p>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="vx-section vx-light">
          <div className="vx-head">
            <div>
              <span className="vx-label">Electronics and control</span>
              <h2 className="vx-h2">Below the software.</h2>
            </div>
            <p className="vx-text">The status shows how far each part is.</p>
          </div>
          <div className="vx-cards">
            {systems.map((s) => (
              <article key={s.title}>
                <span className="vx-label">{s.status}</span>
                <h3>{s.title}</h3>
                <p className="vx-text">{s.text}</p>
              </article>
            ))}
          </div>
        </section>

        <Briefing kind="paper" title="Read the white paper." />
      </main>
      <Footer />
    </>
  );
}
