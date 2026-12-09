// Drawn placeholder: a mountain valley at one time of day. Real media replaces it.

export type Time = 'dawn' | 'day' | 'dusk' | 'night';

const palettes: Record<Time, { sky: [string, string]; ridges: [string, string, string] }> = {
  dawn: { sky: ['#34465c', '#d9ab86'], ridges: ['#8b8e9c', '#4f5866', '#222a31'] },
  day: { sky: ['#7d9db4', '#dbe3e0'], ridges: ['#9fb0b4', '#66777a', '#2f3a38'] },
  dusk: { sky: ['#2c2a45', '#d07a45'], ridges: ['#7a5560', '#40323f', '#1a1620'] },
  night: { sky: ['#05080d', '#18283a'], ridges: ['#16222e', '#0f1820', '#080d11'] },
};

// A fixed pseudo-random ridge line, so that server and browser draw the same shape.
function ridge(seed: number, base: number, height: number): string {
  let value = seed;
  const points: string[] = [`0,900`];
  for (let x = 0; x <= 1600; x += 80) {
    value = (value * 48271) % 2147483647;
    const y = base - (value / 2147483647) * height;
    points.push(`${x},${y.toFixed(0)}`);
  }
  points.push('1600,900');
  return points.join(' ');
}

export default function Scene({ time }: { time: Time }) {
  const { sky, ridges } = palettes[time];
  const id = `sky-${time}`;
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          <stop offset="0.75" stopColor={sky[1]} />
        </linearGradient>
      </defs>
      <rect width="1600" height="900" fill={`url(#${id})`} />
      <polygon points={ridge(7, 640, 300)} fill={ridges[0]} />
      <polygon points={ridge(23, 760, 260)} fill={ridges[1]} />
      <polygon points={ridge(91, 900, 220)} fill={ridges[2]} />
    </svg>
  );
}
