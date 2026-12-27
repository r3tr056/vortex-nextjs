// The scene of each page, and its first light: night or paper.
export type Tone = 'night' | 'paper';

const tones: Record<string, Tone> = {
  '/': 'night',
  '/autonomy': 'night',
  '/autonomy/flightcloud': 'night',
  '/autonomy/onboard-ai': 'night',
};
export const toneFor = (path: string): Tone => tones[path] ?? 'paper';
