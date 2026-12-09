// The three requests that a visitor can make, and the page where each one starts.
export type RequestKind = 'demo' | 'paper' | 'briefing';

export const requests: Record<RequestKind, { label: string; text: string }> = {
  demo: { label: 'Request demo', text: 'Tell us about your task. We arrange a demonstration of the platform.' },
  paper: { label: 'Request white paper', text: 'Tell us who you are and where to send it. We send you the white paper.' },
  briefing: { label: 'Request briefing', text: 'Tell us about your task. Send public information only. We arrange the detailed discussion with you.' },
};

/** The contact form, with the request and the platform already selected. */
export const requestHref = (kind: RequestKind, platform?: string) =>
  kind === 'briefing' ? '/partner#contact-form' : `/partner?request=${kind}${platform ? `&platform=${encodeURIComponent(platform)}` : ''}#contact-form`;

/** The request that fits a page: platforms ask for a demo, autonomy asks for a white paper. */
export const kindForPath = (pathname: string): RequestKind =>
  pathname.startsWith('/systems') ? 'demo' : pathname.startsWith('/autonomy') ? 'paper' : 'briefing';
