'use client';

import { animate } from 'motion';
import { AnimatePresence, motion } from 'motion/react';
import { useSearchParams } from 'next/navigation';
import { useRef, useState } from 'react';

type Status = 'idle' | 'submitting' | 'success' | 'error';

const platforms = ['Ranger', 'Sentinel', 'Stryker', 'Shockwave', 'Atlas', 'FlightCloud'];
const needs = ['Demo', 'White paper', 'Briefing', 'Other'];
const types = ['Defence', 'Government / Enterprise', 'Agriculture / Civil', 'Investment / Partnership', 'Media / Press', 'Other'];
const fromLink: Record<string, string> = { demo: 'Demo', paper: 'White paper', briefing: 'Briefing' };
const typeFromLink: Record<string, string> = { investment: 'Investment / Partnership' };

type Errors = Partial<Record<'firstName' | 'lastName' | 'email' | 'organisation' | 'inquiryType', string>>;

export default function ContactForm() {
  // A link such as /partner?request=demo&platform=Ranger&type=investment fills in the form.
  const params = useSearchParams();
  const wantedNeed = fromLink[params.get('request') ?? ''] ?? 'Briefing';
  const wantedPlatform = platforms.find((p) => p === params.get('platform')) ?? '';
  const wantedType = typeFromLink[params.get('type') ?? ''] ?? '';

  const [status, setStatus] = useState<Status>('idle');
  const [errors, setErrors] = useState<Errors>({});
  const [need, setNeed] = useState(wantedNeed);
  const [sentTo, setSentTo] = useState('');
  const inFlight = useRef(false);

  const check = (data: FormData): Errors => {
    const found: Errors = {};
    const text = (key: string) => String(data.get(key) ?? '').trim();
    if (!text('firstName')) found.firstName = 'Enter your first name.';
    if (!text('lastName')) found.lastName = 'Enter your last name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text('email'))) found.email = 'Enter a valid email address.';
    if (!text('organisation')) found.organisation = 'Enter your organisation.';
    if (!text('inquiryType')) found.inquiryType = 'Select a type.';
    return found;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (inFlight.current) return;
    // Capture the form now: React clears currentTarget once the handler yields.
    const form = e.currentTarget;
    const data = new FormData(form);
    const found = check(data);
    setErrors(found);
    if (Object.keys(found).length) {
      // Wait one tick: the fields get aria-invalid after the next render.
      // The wrong fields shake, and the first one gets the focus.
      setTimeout(() => {
        const wrong = [...form.querySelectorAll<HTMLElement>('[aria-invalid="true"]')];
        if (wrong.length) animate(wrong, { x: [0, -7, 7, -5, 5, 0] }, { duration: 0.45, ease: 'easeOut' });
        wrong[0]?.focus();
      }, 0);
      return;
    }
    inFlight.current = true;
    setStatus('submitting');
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `${data.get('firstName') ?? ''} ${data.get('lastName') ?? ''}`.trim(),
          organisation: data.get('organisation'),
          email: data.get('email'),
          inquiryType: data.get('inquiryType'),
          interest: data.get('platform') || 'All platforms',
          message: `[${need}] ${data.get('message') ?? ''}`.trim(),
          fax_extension: data.get('fax_extension') ?? '',
          source: 'site-contact',
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean };
      if (!res.ok || !json.ok) throw new Error('lead not stored');
      setSentTo(String(data.get('email')));
      setStatus('success');
      form.reset();
    } catch {
      setStatus('error');
    } finally {
      inFlight.current = false;
    }
  };

  if (status === 'success') {
    return (
      <motion.div className="vx-sent" role="status" initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 24 }}>
        <span className="vx-label">Request received</span>
        <h3>Thank you.</h3>
        <p className="vx-text">
          We read your {need.toLowerCase()} request and reply to <strong>{sentTo}</strong>.
        </p>
        <button type="button" className="vx-btn" onClick={() => setStatus('idle')}>Send another request</button>
      </motion.div>
    );
  }

  const busy = status === 'submitting';
  const field = (key: keyof Errors) => ({
    'aria-invalid': errors[key] ? (true as const) : undefined,
    'aria-describedby': errors[key] ? `cf-${key}-error` : undefined,
    disabled: busy,
  });
  const error = (key: keyof Errors) => (
    <AnimatePresence initial={false}>
      {errors[key] && (
        <motion.span
          key={errors[key]}
          className="vx-error"
          id={`cf-${key}-error`}
          initial={{ opacity: 0, height: 0, y: -6 }}
          animate={{ opacity: 1, height: 'auto', y: 0 }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          {errors[key]}
        </motion.span>
      )}
    </AnimatePresence>
  );

  return (
    <form className="vx-formcard" onSubmit={handleSubmit} noValidate aria-busy={busy}>
      <fieldset className="vx-choice" disabled={busy}>
        <legend className="vx-fieldlabel">I need</legend>
        <div>
          {needs.map((n) => (
            <motion.label key={n} animate={{ color: need === n ? '#e9ebe3' : '#121613' }} transition={{ duration: 0.25 }} whileTap={{ scale: 0.96 }}>
              {need === n && <motion.span layoutId="need-pill" className="vx-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              <input type="radio" name="need" value={n} checked={need === n} onChange={() => setNeed(n)} />
              <span>{n}</span>
            </motion.label>
          ))}
        </div>
      </fieldset>

      <div className="vx-formrow">
        <div className="vx-field">
          <label htmlFor="cf-first">First name</label>
          <input id="cf-first" name="firstName" type="text" autoComplete="given-name" {...field('firstName')} />
          {error('firstName')}
        </div>
        <div className="vx-field">
          <label htmlFor="cf-last">Last name</label>
          <input id="cf-last" name="lastName" type="text" autoComplete="family-name" {...field('lastName')} />
          {error('lastName')}
        </div>
      </div>

      <div className="vx-formrow">
        <div className="vx-field">
          <label htmlFor="cf-email">Email address</label>
          <input id="cf-email" name="email" type="email" autoComplete="email" placeholder="name@organisation.in" {...field('email')} />
          {error('email')}
        </div>
        <div className="vx-field">
          <label htmlFor="cf-organisation">Organisation</label>
          <input id="cf-organisation" name="organisation" type="text" autoComplete="organization" placeholder="Company, ministry or unit" {...field('organisation')} />
          {error('organisation')}
        </div>
      </div>

      <div className="vx-formrow">
        <div className="vx-field">
          <label htmlFor="cf-type">Type of enquiry</label>
          <select id="cf-type" name="inquiryType" defaultValue={wantedType} key={wantedType} {...field('inquiryType')}>
            <option value="" disabled>Select a type</option>
            {types.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          {error('inquiryType')}
        </div>
        <div className="vx-field">
          <label htmlFor="cf-platform">Platform</label>
          <select id="cf-platform" name="platform" defaultValue={wantedPlatform} key={wantedPlatform} disabled={busy}>
            <option value="">All platforms</option>
            {platforms.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="vx-field">
        <label htmlFor="cf-message">Message <span>(optional)</span></label>
        <textarea id="cf-message" name="message" rows={5} placeholder="Your task, the place, the time and the number of platforms." disabled={busy} />
      </div>

      {/* Honeypot for bots (people never see or tab into it). */}
      <input name="fax_extension" tabIndex={-1} autoComplete="off" aria-hidden style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, opacity: 0 }} />

      {status === 'error' && (
        <motion.p className="vx-alert" role="alert" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
          We could not send the request. Write to <a href="mailto:info@vortexsystem.org">info@vortexsystem.org</a>.
        </motion.p>
      )}

      <div className="vx-formfoot">
        <button type="submit" className="vx-btn is-ink" disabled={busy}>
          {busy ? 'Sending…' : `Send ${need === 'Other' ? 'request' : need.toLowerCase() + ' request'}`} <span aria-hidden="true">→</span>
        </button>
        <p>Send public information only. Do not send classified data in this form.</p>
      </div>
    </form>
  );
}
