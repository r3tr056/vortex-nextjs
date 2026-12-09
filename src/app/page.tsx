/* eslint-disable @next/next/no-img-element */
import { Fragment } from 'react';
import Link from 'next/link';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import Briefing from '@/components/site/Briefing';
import FilmStory, { type Caption } from '@/components/site/FilmStory';
import PlatformTiles from '@/components/site/PlatformTiles';
import Scene, { type Time } from '@/components/site/Scene';
import { film, slot } from '@/lib/media';

// The keyframes of one continuous flight: public/media/story/k0 ... k8.
// "craft" shows only on the drawn placeholder. Keyframes without a platform are the hand-overs.
const keyframes: { time: Time; craft?: string }[] = [
  { time: 'dawn', craft: 'ranger' },
  { time: 'dawn', craft: 'ranger' },
  { time: 'dawn' },
  { time: 'day', craft: 'sentinel' },
  { time: 'day' },
  { time: 'dusk', craft: 'shockwave' },
  { time: 'night' },
  { time: 'night', craft: 'stryker' },
  { time: 'night' },
];

const captions: Caption[] = [
  { from: 0, to: 0.7, label: 'Vortex Autonomous Systems', title: 'Making machines think.', text: 'Physical AI, command software and platforms. One system, designed and integrated in India.' },
  { from: 0.8, to: 1.7, label: '05:40 · Survey', title: 'Map the ground.', text: 'Ranger flies planned routes and brings back a current picture of the terrain.' },
  { from: 2.7, to: 3.6, label: '13:00 · Surveillance', title: 'Keep watch.', text: 'Sentinel holds a position and sends stabilised video to the ground team.' },
  { from: 4.7, to: 5.6, label: '18:10 · Long distance', title: 'Cover the distance.', text: 'Shockwave takes off vertically, then flies on its wing along the valley.' },
  { from: 6.7, to: 7.4, label: '22:30 · Search and rescue', title: 'Find people.', text: 'In a disaster, a platform can look where a team cannot go quickly.' },
  { from: 7.7, to: 8, label: 'Command and control', title: 'One screen. Every flight.', text: 'FlightCloud plans the mission, shows live telemetry and manages the fleet.' },
];

function layer({ time, craft }: (typeof keyframes)[number], i: number) {
  const still = slot(`k${i}`).poster;
  return (
    <Fragment key={i}>
      <div className="vx-media">
        {still ? (
          <img className="vx-fill" src={still} alt="" loading={i < 2 ? 'eager' : 'lazy'} />
        ) : (
          <>
            <Scene time={time} />
            {craft && <img className="vx-craft-over" src={`/media/cad/${craft}.webp`} alt="" loading={i < 2 ? 'eager' : 'lazy'} />}
          </>
        )}
      </div>
      <span className="vx-flag">{still ? 'Illustration' : `Placeholder · k${i}`}</span>
    </Fragment>
  );
}

export default function HomePage() {
  const flightCloud = slot('auto-flightcloud').poster;
  const onboard = slot('auto-ai').poster;
  return (
    <>
      <Nav />
      <main id="main" className="vx">
        <FilmStory layers={keyframes.map(layer)} captions={captions} film={film()} />

        <section className="vx-section vx-light" id="platforms" style={{ scrollMarginTop: 'var(--vx-nav)' }}>
          <div className="vx-head">
            <div>
              <span className="vx-label">Platforms</span>
              <h2 className="vx-h2">Platforms for the task.</h2>
            </div>
            <p className="vx-text">Multirotor, VTOL and FPV platforms. Each one works with the same software.</p>
          </div>
          <PlatformTiles />
        </section>

        <section className="vx-section">
          <div className="vx-head">
            <div>
              <span className="vx-label">Autonomy</span>
              <h2 className="vx-h2">One mind for the fleet.</h2>
            </div>
            <div>
              <p className="vx-text">Software on the platform and software on the ground, built to work together.</p>
              <div className="vx-actions">
                <Link href="/autonomy" className="vx-btn">Autonomy <span aria-hidden="true">→</span></Link>
              </div>
            </div>
          </div>
          <div className="vx-split">
            <article className="vx-panel">
              <figure>
                {flightCloud ? (
                  <img src={flightCloud} alt="" loading="lazy" />
                ) : (
                  <svg viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                    <g stroke="#e9ebe3" strokeOpacity="0.12" fill="none">
                      {[60, 120, 180, 240, 300, 360].map((y) => (
                        <path key={y} d={`M0 ${y} C 160 ${y - 55}, 300 ${y + 45}, 640 ${y - 20}`} />
                      ))}
                    </g>
                    <path d="M70 320 L190 210 L320 250 L430 130 L560 90" stroke="#b8e043" strokeWidth="2" strokeDasharray="7 7" fill="none" />
                    {[[190, 210], [430, 130], [560, 90]].map(([x, y]) => (
                      <path key={x} d={`M${x} ${y - 11} L${x + 9} ${y + 8} L${x - 9} ${y + 8} Z`} fill="#e9ebe3" />
                    ))}
                    <rect x="62" y="312" width="16" height="16" fill="#b8e043" />
                  </svg>
                )}
                <figcaption>Illustration</figcaption>
              </figure>
              <span className="vx-label">Command and control · In development</span>
              <h3 className="vx-h3">FlightCloud</h3>
              <p className="vx-text">Plan missions, see live telemetry and manage the fleet from one screen.</p>
            </article>
            <article className="vx-panel">
              <figure>
                {onboard ? (
                  <img src={onboard} alt="" loading="lazy" />
                ) : (
                  <svg viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                    <rect width="640" height="400" fill="#18201d" />
                    <path d="M-20 330 C 120 300, 200 200, 330 215 S 520 130, 660 120" stroke="#39463f" strokeWidth="34" fill="none" />
                    <g fill="none" stroke="#b8e043" strokeWidth="2">
                      <rect x="176" y="214" width="66" height="44" />
                      <rect x="420" y="128" width="58" height="40" />
                    </g>
                    <g fill="#b8e043" fontSize="13" fontFamily="monospace">
                      <text x="176" y="206">PERSON</text>
                      <text x="420" y="120">PERSON</text>
                    </g>
                  </svg>
                )}
                <figcaption>Illustration</figcaption>
              </figure>
              <span className="vx-label">Onboard AI · In integration</span>
              <h3 className="vx-h3">Physical AI</h3>
              <p className="vx-text">Models on the platform find and follow objects in the video, also without a network.</p>
            </article>
          </div>
        </section>

        <Briefing />
      </main>
      <Footer />
    </>
  );
}
