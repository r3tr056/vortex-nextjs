// Media slots. Put a file with the slot name into public/media/story/ and build the site again.
// The site uses the file. Without a file, it shows a drawn placeholder.
// Server code only: it reads the file system.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

export type Slot = { id: string; video?: string; poster?: string };

const find = (id: string, extensions: string[]): string | undefined => {
  for (const ext of extensions) {
    const url = `/media/story/${id}.${ext}`;
    if (existsSync(path.join(process.cwd(), 'public', url))) return url;
  }
  return undefined;
};

export const slot = (id: string): Slot => ({
  id,
  video: find(id, ['mp4', 'webm']),
  poster: find(id, ['webp', 'jpg', 'png']),
});

/** Frame ranges of the home page film. scripts/build-story-film.mjs writes this file. */
/** One entry for each step between two keyframes. null = no clip yet. */
export type Film = { clips: ({ start: number; count: number } | null)[] };

export const film = (): Film | null => {
  const file = path.join(process.cwd(), 'public', 'media', 'film', 'manifest.json');
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Film) : null;
};

/** Turntable frames of one platform. scripts/build-turntable.mjs writes the files. */
export type Turn = {
  wire: string[];
  shaded: string[];
  angles: number[];
  dark: boolean;
  camera?: { width: number; height: number; elevation: number; pivot: [number, number, number]; scale: number };
};

export const turn = (slug: string): Turn | null => {
  const file = path.join(process.cwd(), 'public', 'media', 'turn', 'manifest.json');
  if (!existsSync(file)) return null;
  const entry = (JSON.parse(readFileSync(file, 'utf8')) as Record<string, { wire: string[]; shaded: string[]; dark: boolean; camera?: Turn['camera'] }>)[slug];
  if (!entry?.wire.length) return null;
  const url = (kind: string, angle: string) => `/media/turn/${slug}/${kind}-${angle}.webp`;
  return { wire: entry.wire.map((a) => url('wire', a)), shaded: entry.shaded.map((a) => url('shaded', a)), angles: entry.wire.map(Number), dark: entry.dark, camera: entry.camera };
};
