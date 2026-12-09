/* eslint-disable @next/next/no-img-element */
import type { Slot } from '@/lib/media';
import Clip from './Clip';
import HeroSwap from '@/components/motion/HeroSwap';
import Scene, { type Time } from './Scene';

type Props = {
  media: Slot;
  time: Time;
  /** CAD cut-out that shows on the placeholder only. */
  craft?: string;
  label: string;
  title: string;
  text: string;
  heading?: 'h1' | 'h2';
  /** A product on a studio background: show all of it, on the right. */
  studio?: boolean;
  /** A second picture that cross-fades with the first one. */
  also?: string;
  children?: React.ReactNode;
};

// One full-screen chapter: a clip, a still image or a drawn placeholder, with the text at the bottom.
export default function Chapter({ media, time, craft, label, title, text, heading: Heading = 'h2', studio = false, also, children }: Props) {
  const real = media.video ?? media.poster;
  return (
    <section className={studio && real ? 'vx-chapter is-studio' : 'vx-chapter'}>
      <div className="vx-media">
        {media.video ? (
          <Clip src={media.video} poster={media.poster} />
        ) : media.poster ? (
          <img className="vx-fill" src={media.poster} alt="" loading={Heading === 'h1' ? 'eager' : 'lazy'} />
        ) : (
          <>
            <Scene time={time} />
            {craft && <img className="vx-craft-over" src={craft} alt="" loading="lazy" />}
          </>
        )}
        {also && <HeroSwap src={also} />}
      </div>
      <span className="vx-flag">{real ? 'Illustration' : `Placeholder · ${media.id}`}</span>
      <div className="vx-chapter-copy">
        <span className="vx-label">{label}</span>
        <Heading className={Heading === 'h1' ? 'vx-h1' : 'vx-h2'}>{title}</Heading>
        <p className="vx-text">{text}</p>
        {children}
      </div>
    </section>
  );
}
