'use client';

import Link from 'next/link';
import { useEffect } from 'react';

// Shown when a page fails to render. The visitor can try again or go home.
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="main" className="vx" style={{ minHeight: '100vh', display: 'grid', alignContent: 'center', padding: 'var(--vx-pad)' }}>
      <span className="vx-label">Error</span>
      <h1 className="vx-h1" style={{ margin: '18px 0' }}>Something went wrong.</h1>
      <p className="vx-text">The page did not load. Try again. If the error stays, write to info@vortexsystem.org.</p>
      <div className="vx-actions">
        <button type="button" className="vx-btn is-lime" onClick={reset}>Try again <span aria-hidden="true">→</span></button>
        <Link href="/" className="vx-btn">Home <span aria-hidden="true">→</span></Link>
      </div>
    </main>
  );
}
