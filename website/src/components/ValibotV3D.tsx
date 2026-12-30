import { useEffect, useRef, useState } from 'react';

const V_PATH = 'M16 14 H34 L50 56 L66 14 H84 L58 82 H42 Z';
const REST_TRANSFORM = 'rotateX(12deg) rotateY(-16deg)';

const EXTRUSION_SLICES = [
  { z: -16, light: '#082f49', dark: '#041a2b' },
  { z: -12, light: '#0c4a6e', dark: '#082f49' },
  { z: -8, light: '#0c4a6e', dark: '#0b3d5c' },
  { z: -4, light: '#075985', dark: '#0c4a6e' },
  { z: 0, light: '#0369a1', dark: '#075985' },
  { z: 4, light: '#0284c7', dark: '#0369a1' },
  { z: 8, light: '#0284c7', dark: '#0284c7' },
  { z: 12, light: '#0ea5e9', dark: '#0ea5e9' },
];

/**
 * Lightweight sculptural 3D extruded "V" emblem echoing the `v!` brand mark.
 * Built purely with CSS 3D transforms and stacked SVG paths (zero WebGL/Three.js).
 */
export function ValibotV3D() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [tiltTransform, setTiltTransform] = useState<string | null>(null);
  const [canInteract, setCanInteract] = useState(false);

  useEffect(() => {
    const hoverMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setCanInteract(hoverMq.matches && !motionMq.matches);
    update();
    hoverMq.addEventListener('change', update);
    motionMq.addEventListener('change', update);
    return () => {
      hoverMq.removeEventListener('change', update);
      motionMq.removeEventListener('change', update);
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canInteract || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    const rotY = (-nx * 28).toFixed(2);
    const rotX = (ny * 20).toFixed(2);
    setTiltTransform(`rotateX(${rotX}deg) rotateY(${rotY}deg) scale(1.04)`);
  };

  const handlePointerLeave = () => {
    if (!canInteract) return;
    setTiltTransform(null);
  };

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-hidden="true"
      className="relative mx-auto flex h-24 w-28 items-center justify-center select-none"
      style={{ perspective: '900px' }}
    >
      <div
        className={tiltTransform ? 'relative size-22' : 'vve-3d-sway relative size-22'}
        style={{
          transformStyle: 'preserve-3d',
          transform: tiltTransform ?? REST_TRANSFORM,
          transition: 'transform 220ms var(--ease-out)',
        }}
      >
        {/* Soft grounded shadow disc */}
        <div
          className="pointer-events-none absolute right-2 -bottom-2 left-2 h-6 rounded-full bg-primary/20 blur-md dark:bg-primary/25"
          style={{ transform: 'rotateX(78deg) translateZ(-26px)' }}
        />

        {/* Back & mid extrusion slices */}
        {EXTRUSION_SLICES.map((slice) => (
          <svg
            key={slice.z}
            viewBox="0 0 100 96"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 size-full"
            style={{ transform: `translateZ(${slice.z}px)` }}
          >
            <path d={V_PATH} fill={slice.light} className="dark:hidden" />
            <path d={V_PATH} fill={slice.dark} className="hidden dark:inline" />
          </svg>
        ))}

        {/* Crisp front beveled face */}
        <svg
          viewBox="0 0 100 96"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full"
          style={{ transform: 'translateZ(16px)' }}
        >
          <defs>
            <linearGradient id="vve-v-front-light" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0ea5e9" />
              <stop offset="52%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#0369a1" />
            </linearGradient>
            <linearGradient id="vve-v-front-dark" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#7dd3fc" />
              <stop offset="48%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
          </defs>
          <path
            d={V_PATH}
            fill="url(#vve-v-front-light)"
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="1.5"
            strokeLinejoin="round"
            className="dark:hidden"
          />
          <path
            d={V_PATH}
            fill="url(#vve-v-front-dark)"
            stroke="rgba(255,255,255,0.55)"
            strokeWidth="1.25"
            strokeLinejoin="round"
            className="hidden dark:inline"
          />
          {/* Subtle inner specular ridge */}
          <path
            d="M21 17 H31.5 L50 65 L68.5 17 H79"
            fill="none"
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        {/* Floating diagnostic accent node echoing the `v!` mark */}
        <div
          className="pointer-events-none absolute top-2 right-0.5 flex flex-col items-center gap-0.5"
          style={{ transform: 'translateZ(26px)' }}
        >
          <span className="h-3.5 w-1.5 rounded-full bg-primary shadow-sm" />
          <span className="size-1.5 rounded-full bg-primary shadow-sm" />
        </div>
      </div>
    </div>
  );
}
