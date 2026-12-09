import Link from 'next/link';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';

export default function NotFound() {
  return (
    <>
      <Nav />
      <main id="main" className="vx" style={{ paddingTop: 'var(--vx-nav)' }}>
        <section className="vx-section" style={{ minHeight: '60vh' }}>
          <span className="vx-label">Error 404</span>
          <h1 className="vx-h1" style={{ margin: '18px 0' }}>No page here.</h1>
          <div className="vx-actions">
            <Link href="/" className="vx-btn is-lime">Home <span aria-hidden="true">→</span></Link>
            <Link href="/systems" className="vx-btn">Platforms <span aria-hidden="true">→</span></Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
