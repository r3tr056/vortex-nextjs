'use client';

import { animate, inView } from 'motion';
import { useEffect, useRef, useState } from 'react';

// Shows a value. A value that starts with a number counts up with Motion when it comes into view.
export default function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLElement>(null);
  const match = value.match(/^(\d+(?:\.\d+)?)(.*)$/);
  const target = match ? Number(match[1]) : 0;
  const decimals = match?.[1].includes('.') ? match[1].split('.')[1].length : 0;
  const [shown, setShown] = useState(target);

  useEffect(() => {
    const el = ref.current;
    if (!el || !match || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let counter: ReturnType<typeof animate> | undefined;
    const stop = inView(
      el,
      () => {
        setShown(0);
        counter = animate(0, target, { duration: 1.3, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setShown(Number(v.toFixed(decimals))) });
      },
      { amount: 0.6 },
    );
    return () => {
      stop();
      counter?.stop();
    };
    // The value does not change after the first render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!match) return <strong ref={ref}>{value}</strong>;
  return (
    <strong ref={ref}>
      {shown}
      {match[2]}
    </strong>
  );
}
