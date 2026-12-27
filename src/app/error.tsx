'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { Block } from '@/components/stage/Run';

// Shown when a page does not load. The visitor can try again or go home.
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="main" className="vx" data-tone="paper">
      <Block>
        <div style={{ minHeight: '60vh', display: 'grid', alignContent: 'end' }}>
          <h1>The page did not load.</h1>
          <p style={{ marginTop: 20 }}>Try again. If the error stays, write to info@vortexsystem.org.</p>
          <div className="vx-act">
            <button type="button" className="vx-btn" onClick={reset}>Try again</button>
            <Link href="/" className="vx-btn line">Home</Link>
          </div>
        </div>
      </Block>
    </main>
  );
}
