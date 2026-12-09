import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import ContactForm from '@/components/ContactForm';
import Chapter from '@/components/site/Chapter';
import { requestHref } from '@/content/requests';
import { slot } from '@/lib/media';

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
    <>
      <Nav />
      <main id="main" className="vx">
        <Chapter
          heading="h1"
          media={slot('k6')}
          time="night"
          label="Partners and investors"
          title="Build the system with us."
          text="Customers, technology partners and investors: one team answers you."
        />

        <section className="vx-section vx-light">
          <div className="vx-head">
            <div>
              <span className="vx-label">Who we work with</span>
              <h2 className="vx-h2">Three ways to work with us.</h2>
            </div>
            <p className="vx-text">Select the one that fits you. We answer all three from the same team.</p>
          </div>
          <div className="vx-audiences">
            {audiences.map((a) => (
              <article key={a.label}>
                <span className="vx-label">{a.label}</span>
                <h3>{a.title}</h3>
                <p className="vx-text">{a.text}</p>
                <Link href={a.action.href} className="vx-btn">{a.action.label} <span aria-hidden="true">→</span></Link>
              </article>
            ))}
          </div>
        </section>

        <section className="vx-section" id="partners" style={{ scrollMarginTop: 'var(--vx-nav)' }}>
          <div className="vx-head">
            <div>
              <span className="vx-label">Technology partners</span>
              <h2 className="vx-h2">Partner types.</h2>
            </div>
            <p className="vx-text">Tell us what you make and what you need.</p>
          </div>
          <ol className="vx-numbered">
            {partners.map((p, i) => (
              <li key={p.title}>
                <span className="vx-label">{String(i + 1).padStart(2, '0')}</span>
                <h3>{p.title}</h3>
                <p className="vx-text">{p.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="vx-section vx-light" id="investors" style={{ scrollMarginTop: 'var(--vx-nav)' }}>
          <div className="vx-head" style={{ marginBottom: 0 }}>
            <div>
              <span className="vx-label">Investors</span>
              <h2 className="vx-h2">One system, one company.</h2>
            </div>
            <div>
              <p className="vx-text">
                We develop Physical AI, command software and platforms together, so that each one makes the others better.
                If you invest in this field, write to us.
              </p>
              <div className="vx-actions">
                <Link href="/partner?type=investment#contact-form" className="vx-btn is-ink">Contact us <span aria-hidden="true">→</span></Link>
              </div>
            </div>
          </div>
        </section>

        <section className="vx-section" id="procurement" style={{ scrollMarginTop: 'var(--vx-nav)' }}>
          <div className="vx-head">
            <div>
              <span className="vx-label">Procurement</span>
              <h2 className="vx-h2">How to buy.</h2>
            </div>
            <p className="vx-text">We help you to select the correct route.</p>
          </div>
          <div className="vx-cards">
            {routes.map((r) => (
              <article key={r.title}>
                <h3>{r.title}</h3>
                <p className="vx-text">{r.text}</p>
              </article>
            ))}
          </div>
          <ol className="vx-steps">
            {steps.map((s, i) => (
              <li key={s.title}>
                <span className="vx-label">Step {i + 1}</span>
                <h3>{s.title}</h3>
                <p className="vx-text">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="vx-section vx-light" id="contact-form" style={{ scrollMarginTop: 'var(--vx-nav)' }}>
          <div className="vx-contact">
            <div className="vx-contact-side">
              <span className="vx-label">Contact</span>
              <h2 className="vx-h2">Contact us.</h2>
              <p className="vx-text">Fill in the form. Or write to <a href="mailto:info@vortexsystem.org">info@vortexsystem.org</a>.</p>
              <h3>What happens next</h3>
              <ol>
                {next.map((n) => (
                  <li key={n} className="vx-text">{n}</li>
                ))}
              </ol>
              <h3>Where we are</h3>
              <p className="vx-text">Vortex Autonomous Systems Pvt. Ltd.<br />Ghaziabad, Uttar Pradesh, India</p>
            </div>
            <div className="vx-contact-form">
              <Suspense fallback={null}>
                <ContactForm />
              </Suspense>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
