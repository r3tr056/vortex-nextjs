import Link from 'next/link';
import { Beat, Run } from '@/components/stage/Run';
import Scene from '@/components/stage/Scene';

export default function NotFound() {
  return (
    <Scene name="lost" tone="paper">
      <Run from={0} to={0.01}>
        <Beat a={0} b={1} stay look="wide">
          <h1>No page here.</h1>
          <p>The address is wrong, or the page moved. The dots look for a platform too.</p>
          <div className="vx-act">
            <Link href="/" className="vx-btn">Home</Link>
            <Link href="/systems" className="vx-btn line">Platforms</Link>
          </div>
        </Beat>
      </Run>
    </Scene>
  );
}
