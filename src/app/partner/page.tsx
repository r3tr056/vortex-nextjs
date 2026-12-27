import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import ContactForm from '@/components/ContactForm';
import { Beat, Block, Run } from '@/components/stage/Run';
import Scene from '@/components/stage/Scene';
import { requestHref } from '@/content/requests';
import { PARTNER as B } from '@/stage/beats';

export const metadata: Metadata = {
  title: 'Partners and investors',
  description: 'Work with Vortex Autonomous Systems as a customer, a technology partner or an investor.',
};

// Three groups of people that we work with.
const audiences = [
  {
    label: 'Customers',
    title: 'Defence, government and enterprise',
    text: 'See a platform fly, test it on your task and buy it through a route that fits your organisation.',
    action: { label: 'Request demo', href: requestHref('demo') },
  },
  {
    label: 'Technology partners',
    title: 'Integrators, makers and researchers',
    text: 'Put our platforms into your system, make parts with us, or develop sensors, AI and radio links together.',
    action: { label: 'Contact us', href: '#contact-form' },
  },
  {
    label: 'Investors',
    title: 'One system, one company',
    text: 'We develop Physical AI, command software and platforms together. Write to us if you invest in this field.',
    action: { label: 'Contact us', href: '/partner?type=investment#contact-form' },
  },
];

const partners = [
  { title: 'System integrators', text: 'Put our platforms and software into your larger system.' },
  { title: 'Manufacturing partners', text: 'Make composite, electronic and mechanical parts with us.' },
  { title: 'Research and technology', text: 'Develop sensors, AI and radio links with us, from a laboratory or a company.' },
];

const routes = [
  { title: 'GeM', text: 'Government buyers can find us as a registered vendor on the Government e-Marketplace.' },
  { title: 'Innovation programmes', text: 'We take part in Indian defence innovation programmes such as iDEX.' },
  { title: 'Direct contract', text: 'Enterprises and institutions buy platforms, training and support from us directly.' },
];

const steps = [
  { title: 'Request', text: 'Ask for a demo, a white paper or a briefing.' },
  { title: 'Evaluate', text: 'See the platform and test it on your task.' },
  { title: 'Select a route', text: 'Choose GeM, an innovation programme or a direct contract.' },
  { title: 'Deliver and support', text: 'We deliver the platforms and give training and support.' },
];

const next = [
  'We read your request.',
  'We reply to your email address.',
  'We arrange the demo, send the white paper or plan the briefing.',
];

export default function PartnerPage() {
  return (
    <Scene name="partner" tone="paper">
      <Run from={0} to={B.END}>
        <Beat a={0} b={0.75} look="half">
          <h1>Build the system with us.</h1>
          <p>Customers, technology partners and investors: one team answers you.</p>
          <div className="vx-act">
            <a href="#contact-form" className="vx-btn">Contact us</a>
          </div>
        </Beat>
        <Beat a={B.MEET + 0.1} b={B.END} stay>
          <h2>Three groups. One formation.</h2>
          <p>Come from your own direction. We fly the last part together.</p>
        </Beat>
      </Run>

      <Block>
        <div className="vx-duo">
          <header>
            <h2>Three ways to work with us.</h2>
            <p>Select the one that fits you. We answer all three from the same team.</p>
          </header>
          <ul className="vx-list">
            {audiences.map((a) => (
              <li key={a.label}>
                <h3>{a.label}</h3>
                <div>
                  <p><strong>{a.title}.</strong> {a.text}</p>
                  <div className="vx-act">
                    <Link href={a.action.href} className="vx-btn line">{a.action.label}</Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="vx-duo" id="partners">
          <header>
            <h2>Technology partners.</h2>
            <p>Tell us what you make and what you need.</p>
          </header>
          <ul className="vx-list">
            {partners.map((p) => (
              <li key={p.title}>
                <h3>{p.title}</h3>
                <p>{p.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </Block>

      <Block tone="night" id="investors">
        <div className="vx-call">
          <div>
            <h2>One system, one company.</h2>
            <p>We develop Physical AI, command software and platforms together. If you invest in this field, write to us.</p>
          </div>
          <div className="vx-act">
            <Link href="/partner?type=investment#contact-form" className="vx-btn">Contact us</Link>
          </div>
        </div>
      </Block>

      <Block id="procurement">
        <div className="vx-duo">
          <header>
            <h2>How to buy.</h2>
            <p>We help you to select the correct route.</p>
          </header>
          <ul className="vx-list">
            {routes.map((r) => (
              <li key={r.title}>
                <h3>{r.title}</h3>
                <p>{r.text}</p>
              </li>
            ))}
          </ul>
        </div>
        <ol className="vx-steps">
          {steps.map((s) => (
            <li key={s.title}>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </Block>

      <Block id="contact-form">
        <div className="vx-duo">
          <header className="vx-side">
            <div>
              <h2>Contact us.</h2>
              <p>
                Fill in the form. Or write to <a href="mailto:info@vortexsystem.org">info@vortexsystem.org</a>.
              </p>
            </div>
            <div>
              <h3>What happens next</h3>
              <ol>
                {next.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ol>
            </div>
            <div>
              <h3>Where we are</h3>
              <p>
                Vortex Autonomous Systems Pvt. Ltd.
                <br />
                Ghaziabad, Uttar Pradesh, India
              </p>
            </div>
          </header>
          <Suspense fallback={null}>
            <ContactForm />
          </Suspense>
        </div>
      </Block>
    </Scene>
  );
}
