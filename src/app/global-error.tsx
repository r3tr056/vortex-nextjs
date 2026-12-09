'use client';

// Shown when the root layout fails. It has its own html and body, and it does not use the site styles.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#0b0d0c', color: '#e9ebe3', fontFamily: 'system-ui, sans-serif' }}>
        <div style={{ maxWidth: 520, padding: 32 }}>
          <p style={{ fontFamily: 'monospace', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#b8e043' }}>Error</p>
          <h1 style={{ fontFamily: 'monospace', textTransform: 'uppercase' }}>Something went wrong.</h1>
          <p>The site did not load. Try again. If the error stays, write to info@vortexsystem.org.</p>
          <button type="button" onClick={reset} style={{ padding: '12px 20px', background: '#b8e043', color: '#121613', border: 0, fontFamily: 'monospace', textTransform: 'uppercase', cursor: 'pointer' }}>
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
