'use client';

import Link from 'next/link';
import { scroll } from 'motion';
import { useEffect, useRef } from 'react';
import type { Film } from '@/lib/media';

/** "from" and "to" are keyframe positions: 0 is the first keyframe, 1 the second, and so on. */
export type Caption = { from: number; to: number; label: string; title: string; text: string };

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const FADE = 0.25;

// One continuous film that the scroll controls. The keyframes cross-fade into each other. When the
// frame sequence of a clip exists, it plays in the canvas over the keyframes.
export default function FilmStory({ layers, captions, film }: { layers: React.ReactNode[]; captions: Caption[]; film: Film | null }) {
  const ref = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const segments = layers.length - 1;

  useEffect(() => {
    const section = ref.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dir = window.innerWidth < 760 ? 'm' : 'd';
    const stills = section.querySelectorAll<HTMLElement>('[data-layer]');
    const texts = section.querySelectorAll<HTMLElement>('[data-caption]');
    const images = new Map<number, HTMLImageElement>();
    const total = film ? film.clips.reduce((sum, c) => sum + (c?.count ?? 0), 0) : 0;
    let frame = 0;
    let alive = true;

    const request = () => {
      frame ||= requestAnimationFrame(update);
    };
    const load = (index: number) => {
      if (index < 0 || index >= total || images.has(index)) return;
      const image = new Image();
      image.onload = () => alive && request();
      image.src = `/media/film/${dir}/${String(index).padStart(4, '0')}.webp`;
      images.set(index, image);
    };
    const nearest = (index: number) => {
      for (let step = 0; step < 24; step++) {
        for (const candidate of [index - step, index + step]) {
          const image = images.get(candidate);
          if (image?.complete && image.naturalWidth) return image;
        }
      }
      return null;
    };

    // Returns true when the canvas shows the current position.
    const draw = (t: number) => {
      if (!film || still) return false;
      const segment = Math.min(Math.floor(t), segments - 1);
      const clip = film.clips[segment];
      if (!clip) return false;
      const index = clip.start + Math.round(clamp(t - segment) * (clip.count - 1));
      for (let i = index - 6; i <= index + 18; i++) load(i);
      const image = nearest(index);
      const context = canvas.getContext('2d');
      if (!image || !context) return false;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(canvas.clientWidth * ratio);
      const height = Math.round(canvas.clientHeight * ratio);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      // Cover the canvas and keep the centre.
      const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const w = image.naturalWidth * scale;
      const h = image.naturalHeight * scale;
      context.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
      return true;
    };

    function update() {
      frame = 0;
      if (!section || !canvas) return;
      const travel = section.offsetHeight - window.innerHeight;
      const progress = clamp(-section.getBoundingClientRect().top / travel);
      const t = still ? Math.round(progress * segments) : progress * segments;

      stills.forEach((layer, i) => {
        const x = i === 0 ? 1 : clamp((t - (i - 1) - 0.2) / 0.6);
        const opacity = x * x * (3 - 2 * x);
        layer.style.opacity = opacity.toFixed(3);
        layer.style.visibility = opacity > 0 ? 'visible' : 'hidden';
        // A slow move on the picture only. The scale is 1 at its own keyframe, so that the picture
        // agrees with the first and last frames of a clip.
        const picture = layer.firstElementChild as HTMLElement;
        picture.style.transform = still ? 'none' : `scale(${(1 + Math.min(1, Math.abs(t - i)) * 0.07).toFixed(4)})`;
      });
      texts.forEach((text) => {
        const from = Number(text.dataset.from);
        const to = Number(text.dataset.to);
        const opacity = Math.min(from === 0 ? 1 : clamp((t - from) / FADE), to === segments ? 1 : clamp((to - t) / FADE));
        text.style.opacity = opacity.toFixed(3);
        text.style.visibility = opacity > 0 ? 'visible' : 'hidden';
        text.style.transform = `translateY(${((1 - opacity) * 24).toFixed(1)}px)`;
      });
      canvas.style.opacity = draw(t) ? '1' : '0';
      section.style.setProperty('--p', progress.toFixed(4));
    }

    // A coarse pass first, so that a fast scroll always has a near frame.
    if (film && !still) for (let i = 0; i < total; i += 12) load(i);
    update();
    // Motion reads the scroll position of the section. The film draws on each change.
    const stopScroll = scroll(() => request(), { target: section, offset: ['start start', 'end end'] });
    window.addEventListener('resize', request);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      stopScroll();
      window.removeEventListener('resize', request);
    };
  }, [film, segments]);

  return (
    <section className="vx-film" ref={ref} style={{ height: `calc(${segments * 90}vh + 100vh)` }}>
      <span id="missions" className="vx-film-anchor" style={{ top: '90vh' }} />
      <div className="vx-film-stage">
        {layers.map((layer, i) => (
          <div key={i} data-layer className="vx-film-layer" style={{ opacity: i === 0 ? 1 : 0 }}>
            {layer}
          </div>
        ))}
        <canvas ref={canvasRef} className="vx-film-canvas" aria-hidden="true" />
        <div className="vx-film-shade" />
        {captions.map((c, i) => (
          <div
            key={c.title}
            data-caption
            data-from={c.from}
            data-to={c.to}
            className="vx-film-caption"
            style={{ opacity: i === 0 ? 1 : 0, visibility: i === 0 ? 'visible' : 'hidden' }}
          >
            <span className="vx-label">{c.label}</span>
            {i === 0 ? <h1 className="vx-h1">{c.title}</h1> : <h2 className="vx-h2">{c.title}</h2>}
            <p className="vx-text">{c.text}</p>
            {i === 0 && (
              <div className="vx-actions">
                <Link href="/systems" className="vx-btn is-lime">Platforms <span aria-hidden="true">→</span></Link>
                <Link href="/partner#contact-form" className="vx-btn">Request briefing <span aria-hidden="true">→</span></Link>
              </div>
            )}
          </div>
        ))}
        <a href="#platforms" className="vx-film-skip">Skip the film ↓</a>
        <div className="vx-film-progress" />
      </div>
    </section>
  );
}
