// Loads the 3D stage one time, in the browser only. Without WebGL 2 or the stream decoder, the pages stay flat.
type Engine = typeof import('@/stage/stage');

let engine: Promise<Engine | null> | null = null;

export const stageOn = () => document.documentElement.classList.contains('stage');

export function loadStage(): Promise<Engine | null> {
  if (!stageOn()) return Promise.resolve(null);
  return (engine ??= import('@/stage/stage').then(
    (m) => {
      m.start();
      return m;
    },
    (error) => {
      goFlat(error);
      return null;
    },
  ));
}

/** The 3D picture is not possible: show the normal page with pictures. */
export function goFlat(error: unknown) {
  console.error(error);
  document.documentElement.classList.remove('stage', 'stage-ready');
}

/** This script runs before the first paint, so that the page does not change its layout later.
 * A computer that draws 3D without a graphics unit gets the flat page: the 3D picture would be too slow. */
export const stageCheck = `try{if('DecompressionStream' in window&&document.createElement('canvas').getContext('webgl2',{failIfMajorPerformanceCaveat:true}))document.documentElement.classList.add('stage')}catch(e){}`;

// The change between two pages. The veil covers the picture until the new scene is ready.
export const change = { viaNext: false };
export const veil = (on: boolean) => document.documentElement.classList.toggle('stage-veil', on);
