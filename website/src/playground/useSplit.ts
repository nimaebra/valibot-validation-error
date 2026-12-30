import { type KeyboardEvent, type PointerEvent, useRef, useState } from 'react';

const MIN = 25;
const MAX = 70;
const clamp = (value: number) => Math.min(MAX, Math.max(MIN, value));

/** Width of the left pane in percent, with pointer and keyboard handlers for the divider. */
export function useSplit(initial: number) {
  const [split, setSplit] = useState(initial);
  const container = useRef<HTMLDivElement>(null);

  const dividerProps = {
    role: 'separator' as const,
    tabIndex: 0,
    'aria-orientation': 'vertical' as const,
    'aria-label': 'Resize panels',
    'aria-valuenow': Math.round(split),
    'aria-valuemin': MIN,
    'aria-valuemax': MAX,
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const box = container.current?.getBoundingClientRect();
      if (!box || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
      setSplit(clamp(((event.clientX - box.left) / box.width) * 100));
    },
    onDoubleClick: () => setSplit(initial),
    onKeyDown: (event: KeyboardEvent) => {
      const step = { ArrowLeft: -4, ArrowRight: 4, Home: -100, End: 100 }[event.key];
      if (!step) return;
      event.preventDefault();
      setSplit((value) => clamp(value + step));
    },
  };
  return { split, container, dividerProps };
}
