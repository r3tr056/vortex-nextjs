/* eslint-disable @next/next/no-img-element */
import Image from 'next/image';
import Link from 'next/link';
import { products } from '@/content/products';
import { slot } from '@/lib/media';

const layout: Record<string, string> = {
  ranger: ' is-wide',
  sentinel: ' is-wide',
  shockwave: ' is-dark',
  atlas: ' is-dark',
};

export default function PlatformTiles() {
  return (
    <div className="vx-tiles">
      {products.map((p) => {
        // A realistic image (public/media/story/tile-<slug>) replaces the CAD view.
        const photo = slot(`tile-${p.slug}`).poster;
        const inner = (
          <>
            {photo ? (
              <img className="vx-photo" src={photo} alt={`${p.name}, ${p.type}`} loading="lazy" />
            ) : p.image.endsWith('.webp') ? (
              <img src={p.image} alt={`${p.name}, ${p.type}`} loading="lazy" />
            ) : (
              <Image className="vx-photo" src={p.image} alt={`${p.name}, ${p.type}`} fill sizes="(max-width: 640px) 100vw, 33vw" />
            )}
            <div className="vx-tile-foot">
              <div>
                <span className="vx-label">{p.type}</span>
                <h3 className="vx-h3">{p.name}</h3>
              </div>
              <span className="vx-label">→</span>
            </div>
          </>
        );
        const className = `vx-tile${layout[p.slug] ?? ''}${photo ? ' is-dark' : ''}`;
        return (
          <Link key={p.slug} href={`/systems/${p.slug}`} className={className}>{inner}</Link>
        );
      })}
    </div>
  );
}
