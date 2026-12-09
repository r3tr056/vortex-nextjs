import Link from 'next/link';
import { requestHref, requests, type RequestKind } from '@/content/requests';

// Last block of a page: one clear action and the registrations.
export default function Briefing({ title = 'Talk to the engineers.', kind = 'briefing', platform }: { title?: string; kind?: RequestKind; platform?: string }) {
  return (
    <section className="vx-section">
      <div className="vx-head" style={{ marginBottom: 0 }}>
        <div>
          <span className="vx-label">DPIIT recognised startup · GeM registered vendor · iDEX applicant</span>
          <h2 className="vx-h2">{title}</h2>
        </div>
        <div>
          <p className="vx-text">{requests[kind].text}</p>
          <div className="vx-actions">
            <Link href={requestHref(kind, platform)} className="vx-btn is-lime">{requests[kind].label} <span aria-hidden="true">→</span></Link>
            <Link href="/company" className="vx-btn">Company <span aria-hidden="true">→</span></Link>
          </div>
        </div>
      </div>
    </section>
  );
}
