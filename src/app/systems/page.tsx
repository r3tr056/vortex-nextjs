import type { Metadata } from 'next';
import Link from 'next/link';
import Call from '@/components/site/Call';
import { Beat, Block, Rail, Run } from '@/components/stage/Run';
import Scene from '@/components/stage/Scene';
import { keyNumbers, products } from '@/content/products';
import { SYSTEMS as B } from '@/stage/beats';

export const metadata: Metadata = {
  title: 'Platforms',
  description: 'Ranger, Sentinel, Stryker, Shockwave and Atlas: unmanned platforms from Vortex Autonomous Systems.',
};

const at = (i: number) => B.FIRST + i * B.STEP;

export default function PlatformsPage() {
  return (
    <Scene name="systems" tone="paper">
      <Run
        from={0}
        to={B.END}
        marks={products.map((p, i) => [`${p.slug}-view`, at(i) + 0.35])}
        rail={<Rail label="Platforms on this page" items={products.map((p, i) => ({ name: p.name, href: `#${p.slug}-view`, p: at(i) - 0.3, q: at(i) + B.STEP - 0.3 }))} />}
      >
        <Beat a={0} b={0.8} look="half">
          <h1>Five platforms.</h1>
          <p>Each one starts as a drawing. Each one works with the same software.</p>
        </Beat>
        {products.map((p, i) => (
          <Beat key={p.slug} a={at(i) - 0.12} b={at(i) + 0.82}>
            <h2>{p.name}</h2>
            <p>{p.summary}</p>
            <div className="vx-act">
              <Link href={`/systems/${p.slug}`} className="vx-btn">Look inside {p.name}</Link>
            </div>
          </Beat>
        ))}
        <Beat a={B.ALL + 0.1} b={B.END} stay look="end">
          <h2>Select one.</h2>
        </Beat>
      </Run>
      <Block>
        <table className="vx-compare">
          <thead>
            <tr>
              <th scope="col">Platform</th>
              <th scope="col">Task</th>
              {keyNumbers.map((k) => (
                <th key={k} scope="col">{k}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.slug}>
                <th scope="row">
                  <Link href={`/systems/${p.slug}`} className="vx-name">{p.name}</Link>
                </th>
                <td>{p.type}</td>
                {keyNumbers.map((k) => {
                  const s = p.specs.find((q) => q.label === k);
                  return <td key={k} data-label={k}>{s?.short ?? s?.value}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p style={{ marginTop: 28 }}>The endurance is with no payload. The Stryker values are for the 7 inch size.</p>
      </Block>
      <Call kind="demo" title="See it fly." tone="night" />
    </Scene>
  );
}
