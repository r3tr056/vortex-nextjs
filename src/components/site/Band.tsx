/* eslint-disable @next/next/no-img-element */
import { slot } from '@/lib/media';

// A wide picture with a caption. It shows only when the file exists in public/media/story/<id>.webp,
// so that a page never shows an empty frame.
export default function Band({ id, caption }: { id: string; caption: string }) {
  const { poster } = slot(id);
  if (!poster) return null;
  return (
    <figure className="vx-band">
      <img src={poster} alt={caption} loading="lazy" />
      <figcaption className="vx-label">{caption}</figcaption>
    </figure>
  );
}
