import Link from 'next/link';
import { requestHref, requests } from '@/content/requests';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import Briefing from '@/components/site/Briefing';
import Chapter from '@/components/site/Chapter';
import { slot } from '@/lib/media';

type Props = {
  image: string;
  status: string;
  title: string;
  summary: string;
  heading: string;
  note: string;
  functions: { title: string; text: string }[];
  other: { href: string; label: string };
};

// One page for one software product: picture, status and functions.
export default function SoftwarePage({ image, status, title, summary, heading, note, functions, other }: Props) {
  return (
    <>
      <Nav />
      <main id="main" className="vx">
        <Chapter heading="h1" media={slot(image)} time="night" label={status} title={title} text={summary}>
          <div className="vx-actions">
            <Link href={requestHref('paper')} className="vx-btn is-lime">{requests.paper.label} <span aria-hidden="true">→</span></Link>
            <Link href={other.href} className="vx-btn">{other.label} <span aria-hidden="true">→</span></Link>
          </div>
        </Chapter>
        <section className="vx-section vx-light">
          <div className="vx-head">
            <div>
              <span className="vx-label">Functions</span>
              <h2 className="vx-h2">{heading}</h2>
            </div>
            <p className="vx-text">{note}</p>
          </div>
          <table className="vx-table">
            <tbody>
              {functions.map((f) => (
                <tr key={f.title}>
                  <th scope="row">{f.title}</th>
                  <td>{f.text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <Briefing kind="paper" title="Read the white paper." />
      </main>
      <Footer />
    </>
  );
}
