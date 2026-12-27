// The second thread: it reads the 3D files and calculates the valley, so that the page can always scroll.
import { job } from './decode.js';

addEventListener('message', async ({ data: { id, ...task } }) => {
  try {
    const out = await job(task),
      move = Object.values(out ?? {})
        .filter((v) => ArrayBuffer.isView(v))
        .map((v) => v.buffer);
    postMessage({ id, out }, move);
  } catch (error) {
    postMessage({ id, error: String(error?.message ?? error) });
  }
});
