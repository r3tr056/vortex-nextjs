import Link from 'next/link';
import { Block } from '@/components/stage/Run';
import { requestHref, requests, type RequestKind } from '@/content/requests';

/** The last block of a page: one clear request. */
export default function Call({ title, kind = 'briefing', platform, tone = 'paper' }: { title: string; kind?: RequestKind; platform?: string; tone?: 'paper' | 'night' }) {
  return (
    <Block tone={tone}>
      <div className="vx-call">
        <div>
          <h2>{title}</h2>
          <p>{requests[kind].text}</p>
        </div>
        <div className="vx-act">
          <Link href={requestHref(kind, platform)} className="vx-btn">
            {requests[kind].label}
          </Link>
        </div>
      </div>
    </Block>
  );
}
