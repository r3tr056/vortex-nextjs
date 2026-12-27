// The texts of the platform pages, in the order of the 3D scene. The scene is in src/stage/platform.js.
import { PLATFORM as B } from '@/stage/beats';
import { product, type Product } from './products';

export type StoryBeat = { a: number; b: number; title: string; text: string; status?: string };

const strength = (p: Product, title: string) => {
  const s = p.strengths.find((q) => q.title === title);
  if (!s) throw new Error(`${p.name} has no strength with the name ${title}.`);
  return s;
};
const feature = (p: Product, title: string) => {
  const f = p.features.find((q) => q.title === title);
  if (!f) throw new Error(`${p.name} has no feature with the name ${title}.`);
  return f;
};
const mode = (p: Product, title: string) => p.modes.find((q) => q.title === title)?.text ?? '';

/** stops: the parts that the camera visits. acts: start and end after the start of the special scene. */
type Plan = { stops: (p: Product) => { title: string; text: string; status?: string }[]; acts: (p: Product) => [number, number, { title: string; text: string; status?: string }][] };

const plans: Record<string, Plan> = {
  ranger: {
    stops: (p) => [strength(p, 'Stabilised camera'), strength(p, 'Onboard AI computer'), strength(p, 'Dual GNSS')],
    acts: (p) => [
      [0.1, 1.2, strength(p, 'Folding arms')],
      [1.5, 3.1, strength(p, 'Autonomous mapping')],
    ],
  },
  sentinel: {
    stops: (p) => [strength(p, 'EO and thermal camera'), strength(p, 'Onboard compute in the nose'), strength(p, 'High-altitude propellers')],
    acts: (p) => [
      [0.1, 1.45, { title: 'The body moves. The view stays.', text: feature(p, 'Stabilised camera').text }],
      [1.75, 3.05, { title: 'Day and night.', text: `${mode(p, 'Day camera (EO)')} ${mode(p, 'Thermal and night (IR)')}` }],
    ],
  },
  stryker: {
    stops: (p) => [strength(p, 'HD digital video'), strength(p, 'Mission without satellites'), feature(p, 'Rear antennas')],
    acts: (p) => [
      [0.1, 1.15, feature(p, 'Movable battery')],
      [1.3, 2.1, strength(p, '7, 10 and 15 inch')],
      [2.3, 3.15, strength(p, 'Swarm native')],
    ],
  },
  shockwave: {
    stops: (p) => [strength(p, 'Quick assembly'), feature(p, 'Four lift rotors'), feature(p, 'V-shaped tail')],
    acts: (p) => [
      [0.1, 1.15, strength(p, 'No runway')],
      [1.4, 2.2, { title: 'Then the wing carries it.', text: feature(p, 'Rear propeller').text }],
      [2.35, 3.1, strength(p, 'Long endurance')],
    ],
  },
  atlas: {
    stops: (p) => [strength(p, 'Heavy lift'), strength(p, 'Autonomous delivery'), strength(p, 'Folding arms')],
    acts: (p) => [
      [0.1, 1.35, { title: 'Cargo, medicine or sensors.', text: 'The load plate takes a closed cargo box, a box for medicine, or survey equipment.' }],
      [1.65, 3.05, strength(p, 'Motor-out flight')],
    ],
  },
};

export function storyFor(slug: string): StoryBeat[] {
  const p = product(slug),
    plan = plans[slug];
  if (!p || !plan) return [];
  const pick = ({ title, text, status }: { title: string; text: string; status?: string }) => ({ title, text, status });
  return [
    ...plan.stops(p).map((s, i) => ({ a: B.STOP - 0.12 + i * B.STEP, b: B.STOP + B.STEP - 0.2 + i * B.STEP, ...pick(s) })),
    ...plan.acts(p).map(([a, b, s]) => ({ a: B.SIG + a, b: B.SIG + b, ...pick(s) })),
  ];
}
