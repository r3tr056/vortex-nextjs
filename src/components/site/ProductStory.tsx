'use client';
/* eslint-disable @next/next/no-img-element */
import { animate, scroll } from 'motion';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import CountUp from './CountUp';

export type Step = { act: string; title: string; text: string; status?: string; image?: string; part?: string; add?: { min: Point3; max: Point3 }[]; frame?: number };
/** A part with a marker position on the still drawing (percent), and a 3D point (mm) for the turntable. */
export type Point3 = [number, number, number];
export type Part = { title: string; x?: number; y?: number; at?: Point3 | Point3[] };
export type Camera = { width: number; height: number; elevation: number; pivot: [number, number, number]; scale: number };
export type TurnData = { wire: string[]; shaded: string[]; angles: number[]; dark: boolean; camera?: Camera };

type Props = {
  name: string;
  /** Aspect ratio of the still drawing, for example "3000 / 2295". */
  ratio: string;
  parts: Part[];
  steps: Step[];
  /** The key numbers. They stay on the screen during the story. */
  numbers: { label: string; value: string }[];
  /** One wireframe and one real-look picture. They are used when there are no turntable frames. */
  still: { wire: string; real?: string };
  turn?: TurnData | null;
  /** Frames of a layout change (for example a battery that slides). Steps with a frame number play them. */
  sequence?: string[];
};

const REAL_UNITS = 1; // scroll length of the change to the real look, in steps
const side = (degrees: number) => ['Front', 'Right side', 'Back', 'Left side'][Math.round(degrees / 90) % 4];

// Position of a 3D point in a turntable frame, in percent. The camera is orthographic.
// Vehicle frame: x forward, y left, z up. At angle 0 the nose looks at the camera.
function project(at: Point3, degrees: number, cam: Camera): { x: number; y: number } {
  const turnAngle = (degrees * Math.PI) / 180;
  const elevation = (cam.elevation * Math.PI) / 180;
  const view = (p: Point3) => {
    const px = p[0] * Math.cos(turnAngle) - p[1] * Math.sin(turnAngle);
    const py = p[0] * Math.sin(turnAngle) + p[1] * Math.cos(turnAngle);
    return { across: py, up: -Math.sin(elevation) * px + Math.cos(elevation) * p[2] };
  };
  const point = view(at);
  const centre = view(cam.pivot);
  const pixels = cam.height / (2 * cam.scale);
  const x = cam.width / 2 + pixels * (point.across - centre.across);
  const y = cam.height / 2 - pixels * (point.up - centre.up);
  return { x: (x / cam.width) * 100, y: (y / cam.height) * 100 };
}

// The faces of an illustrative box that the camera sees, far faces first. Each face is a list of corner points.
function boxFaces(box: { min: Point3; max: Point3 }, degrees: number, cam: Camera): { x: number; y: number }[][] {
  const turnAngle = (degrees * Math.PI) / 180;
  const elevation = (cam.elevation * Math.PI) / 180;
  const { min, max } = box;
  const corner = (a: 0 | 1, b: 0 | 1, c: 0 | 1): Point3 => [a ? max[0] : min[0], b ? max[1] : min[1], c ? max[2] : min[2]];
  // Each face: the outward normal and its four corners in order around the face.
  const faces: { normal: Point3; points: Point3[] }[] = [
    { normal: [1, 0, 0], points: [corner(1, 0, 0), corner(1, 1, 0), corner(1, 1, 1), corner(1, 0, 1)] },
    { normal: [-1, 0, 0], points: [corner(0, 0, 0), corner(0, 1, 0), corner(0, 1, 1), corner(0, 0, 1)] },
    { normal: [0, 1, 0], points: [corner(0, 1, 0), corner(1, 1, 0), corner(1, 1, 1), corner(0, 1, 1)] },
    { normal: [0, -1, 0], points: [corner(0, 0, 0), corner(1, 0, 0), corner(1, 0, 1), corner(0, 0, 1)] },
    { normal: [0, 0, 1], points: [corner(0, 0, 1), corner(1, 0, 1), corner(1, 1, 1), corner(0, 1, 1)] },
  ];
  const toward = (p: Point3) => (p[0] * Math.cos(turnAngle) - p[1] * Math.sin(turnAngle)) * Math.cos(elevation) + p[2] * Math.sin(elevation);
  return faces
    .filter((f) => toward(f.normal) > 1e-6)
    .map((f) => ({ f, depth: toward(f.points.reduce<Point3>((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4, s[2] + p[2] / 4], [0, 0, 0])) }))
    .sort((a, b) => a.depth - b.depth)
    .map(({ f }) => f.points.map((p) => project(p, degrees, cam)));
}

// A part can have more than one point (four arm hinges, four propellers). Use the one that is nearest to the camera.
function pick(at: Point3 | Point3[], degrees: number, cam: Camera): { x: number; y: number } {
  const list = Array.isArray(at[0]) ? (at as Point3[]) : [at as Point3];
  const turnAngle = (degrees * Math.PI) / 180;
  const elevation = (cam.elevation * Math.PI) / 180;
  // Distance toward the camera. A larger value = nearer to the camera.
  const near = (p: Point3) => (p[0] * Math.cos(turnAngle) - p[1] * Math.sin(turnAngle)) * Math.cos(elevation) + p[2] * Math.sin(elevation);
  const best = list.reduce((a, b) => (near(b) > near(a) ? b : a));
  return project(best, degrees, cam);
}

// A tall section with one pinned stage. The scroll position selects the step.
// The platform turns a little in each step. After the last mode, the wireframe changes to the real look.
export default function ProductStory({ name, ratio, parts, steps, numbers, still, turn, sequence }: Props) {
  const box = useRef<HTMLElement>(null);
  const [unit, setUnit] = useState(0);

  const [ratioW, ratioH] = (turn?.camera ? `${turn.camera.width} / ${turn.camera.height}` : ratio).split('/').map(Number);
  const aspect = ratioH ? ratioW / ratioH : 1.5;
  const count = steps.length;
  const hasReal = Boolean(turn?.shaded.length || still.real);
  const total = count + (hasReal ? REAL_UNITS : 0);

  // Motion reads the scroll progress of the section: 0 at its top, 1 at its end.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    return scroll((progress: number) => setUnit(progress * total), { target: el, offset: ['start start', 'end end'] });
  }, [total]);

  // Load all turntable frames one time, so that the turn does not flicker.
  useEffect(() => {
    if (!turn) return;
    const keep = [...turn.wire, ...turn.shaded].map((src) => {
      const image = new Image();
      image.src = src;
      return image;
    });
    return () => {
      keep.length = 0;
    };
  }, [turn]);

  const go = useCallback(
    (at: number) => {
      const el = box.current;
      if (!el) return;
      const range = el.offsetHeight - window.innerHeight;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const from = window.scrollY;
      const to = top + (at / total) * range;
      animate(from, to, { duration: Math.min(1.2, 0.35 + Math.abs(to - from) / 4000), ease: [0.65, 0, 0.35, 1], onUpdate: (v) => window.scrollTo(0, v) });
    },
    [total],
  );

  const index = Math.min(count - 1, Math.floor(unit));
  const step = steps[index];
  const inSteps = unit < count;
  const realT = hasReal ? Math.min(1, Math.max(0, (unit - count) / REAL_UNITS)) : 0;

  // The turn goes through all steps: one full turn from the first step to the end of the last one.
  // The layout steps (the last steps of Stryker) show their own drawings, so the turn stops before them.
  const layoutSteps = steps.flatMap((s, i) => (s.image || s.frame !== undefined ? [{ s, i }] : []));
  const firstLayout = layoutSteps.length ? layoutSteps[0].i : count;
  const stepFloat = unit - 0.5; // equal to the step number in the middle of a step
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  const layoutOpacity = layoutSteps.length ? clamp((unit - (firstLayout - 0.2)) / 0.4) * (1 - realT) : 0;
  // The frame of the layout sequence: it goes from one step frame to the next while the visitor scrolls.
  const keys = layoutSteps.filter((l) => l.s.frame !== undefined).map((l) => ({ at: l.i, frame: l.s.frame as number }));
  let sequenceFrame = 0;
  if (keys.length) {
    sequenceFrame = stepFloat <= keys[0].at ? keys[0].frame : keys[keys.length - 1].frame;
    for (let k = 0; k < keys.length - 1; k++) {
      if (stepFloat > keys[k].at && stepFloat <= keys[k + 1].at) {
        sequenceFrame = keys[k].frame + ((stepFloat - keys[k].at) / (keys[k + 1].at - keys[k].at)) * (keys[k + 1].frame - keys[k].frame);
      }
    }
  }
  const last = turn ? turn.wire.length - 1 : 0;
  const frameIndex = turn ? Math.min(last, Math.round(Math.min(1, unit / firstLayout) * last)) : 0;
  const degrees = turn ? turn.angles[frameIndex] : 0;
  const wireSrc = turn ? turn.wire[frameIndex] : still.wire;
  const realSrc = turn ? (turn.shaded.length ? turn.shaded[Math.min(frameIndex, turn.shaded.length - 1)] : undefined) : still.real;

  // The label of the current feature. The marker follows the part while the platform turns.
  const labels: { part: Part; text: string; isCurrent: boolean; x: number; y: number }[] = [];
  if (inSteps) {
    steps.slice(0, index + 1).forEach((s, i) => {
      const part = parts.find((p) => p.title === s.part);
      // Only the label of the current step shows. Earlier labels would hide the picture.
      if (!part || i !== index) return;
      let place: { x: number; y: number } | null = null;
      if (turn) {
        if (turn.camera && part.at) place = pick(part.at, degrees, turn.camera);
      } else if (part.x !== undefined && part.y !== undefined) {
        place = { x: part.x, y: part.y };
      }
      if (!place) return;
      const earlier = labels.findIndex((l) => l.part.title === part.title);
      if (earlier >= 0) labels.splice(earlier, 1);
      labels.push({ part, text: s.title, isCurrent: i === index, ...place });
    });
  }

  const acts = steps.reduce<{ name: string; at: number }[]>((list, s, i) => (list.some((a) => a.name === s.act) ? list : [...list, { name: s.act, at: i + 0.01 }]), []);

  return (
    <section ref={box} className="vx-story" style={{ height: `${total * 70 + 100}vh` }} aria-label={`${name}: features and modes`}>
      <div className="vx-story-stage">
        <div className="vx-story-art" style={{ aspectRatio: `${ratioW} / ${ratioH}`, ['--ratio' as string]: aspect }}>
          <div className="vx-story-glow" style={{ opacity: realT }} />
          <img src={wireSrc} alt="" className="vx-story-layer" style={{ opacity: (1 - realT) * (1 - layoutOpacity) }} />
          {realSrc && <img src={realSrc} alt="" className={turn?.dark ? 'vx-story-layer is-blend' : 'vx-story-layer vx-story-real'} style={{ opacity: realT }} />}
          {layoutOpacity > 0 && (
            <div className="vx-story-layout" style={{ opacity: layoutOpacity }}>
              {sequence && sequence.length ? (
                <img src={sequence[Math.min(sequence.length - 1, Math.round(sequenceFrame))]} alt="" />
              ) : (
                layoutSteps.map(({ s, i }) => <img key={s.title} className="is-ink" src={s.image} alt="" style={{ opacity: clamp(1 - Math.abs(stepFloat - i)) }} />)
              )}
            </div>
          )}
          <AnimatePresence>
            {labels.map(({ part, text, isCurrent, x, y }) => (
              <motion.span
                key={`${part.title}-${text}`}
                className={`vx-callout${x > 55 ? ' is-left' : ''}`}
                style={{ left: `${x}%`, top: `${y}%` }}
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: isCurrent ? 1 : 0.5, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 300, damping: 26 }}
              >
                <motion.i
                  className="vx-callout-dot"
                  animate={{ boxShadow: ['0 0 0 0 rgba(184,224,67,0.5)', '0 0 0 14px rgba(184,224,67,0)'] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
                />
                <motion.b initial={{ opacity: 0, x: x > 55 ? 10 : -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.12, duration: 0.35 }}>
                  {text}
                </motion.b>
              </motion.span>
            ))}
          </AnimatePresence>
          {inSteps && step.add && turn?.camera && (
            <motion.svg key={step.title} className="vx-add" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
              {step.add.flatMap((box, b) =>
                boxFaces(box, degrees, turn.camera!).map((face, f) => (
                  <polygon key={`${b}-${f}`} points={face.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ')} />
                )),
              )}
            </motion.svg>
          )}
          {turn && inSteps && (
            <span className="vx-view-label" aria-hidden="true">
              {side(degrees)} · {String(degrees).padStart(3, '0')}°{step.add ? ' · Illustration' : ''}
            </span>
          )}
        </div>

        <div className="vx-story-copy">
          <nav className="vx-acts" aria-label="Parts of the story">
            {acts.map((a, i) => (
              <button key={a.name} type="button" className={step.act === a.name ? 'is-on' : ''} onClick={() => go(a.at)}>
                {String(i + 1).padStart(2, '0')} {a.name}
                {step.act === a.name && <motion.span layoutId="story-act" className="vx-act-line" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
              </button>
            ))}
          </nav>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={index}
              className="vx-story-step"
              aria-live="polite"
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            >
              {step.status && <span className="vx-chip">{step.status}</span>}
              <h2 className="vx-h2">{step.title}</h2>
              <p className="vx-text">{step.text}</p>
            </motion.div>
          </AnimatePresence>
          <dl className="vx-readout">
            {numbers.map((n, i) => (
              <div key={`${n.label}-${i}`}>
                <dd><CountUp value={n.value} /></dd>
                <dt className="vx-label">{n.label}</dt>
              </div>
            ))}
          </dl>
          <ol className="vx-dots" aria-label="Steps">
            {steps.map((s, i) => (
              <li key={s.title}>
                <motion.button
                  type="button"
                  onClick={() => go(i + 0.5)}
                  aria-label={`${s.act}: ${s.title}`}
                  aria-current={i === index && inSteps}
                  animate={{ backgroundColor: i === index && inSteps ? '#b8e043' : unit > i + 1 ? '#9ca59d' : 'rgba(233,235,227,0.16)', width: i === index && inSteps ? 48 : 28 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
