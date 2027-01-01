import React from 'react';
import { TREES, type TreeKind } from '../../../shared/components/nature/trees';
import './FlightRoute.css';

const PATH = 'M30 142 Q300 -46 570 142';
/** El mismo avión de react-icons/fa que usa el menú. */
const PLANE =
  'M480 192H365.71L260.61 8.06A16.014 16.014 0 0 0 246.71 0h-65.5c-10.63 0-18.3 10.17-15.38 20.39L214.86 192H112l-43.2-57.6c-3.02-4.03-7.77-6.4-12.8-6.4H16.01C5.6 128-2.04 137.78.49 147.88L32 256 .49 364.12C-2.04 374.22 5.6 384 16.01 384H56c5.04 0 9.78-2.37 12.8-6.4L112 320h102.86l-49.03 171.6c-2.92 10.22 4.75 20.4 15.38 20.4h65.5c5.74 0 11.04-3.08 13.89-8.06L365.71 320H480c35.35 0 96-28.65 96-64s-60.65-64-96-64z';

const KINDS: TreeKind[] = ['cipres', 'araucaria', 'coihue', 'cipres', 'coihue', 'araucaria', 'cipres'];
/** Una fila de árboles a lo largo de la ruta. */
const FOREST = Array.from({ length: 34 }, (_, i) => ({
  x: 24 + i * 16.8,
  kind: KINDS[i % KINDS.length],
  s: 0.85 + ((i * 37) % 10) * 0.055,
}));

/** x del avión cuando recorrió `percent` del largo de la curva. */
function planeX(percent: number) {
  const point = (t: number) => [30 * (1 - t) ** 2 + 600 * t * (1 - t) + 570 * t * t, 142 * (1 - t) ** 2 - 92 * t * (1 - t) + 142 * t * t];
  const points = Array.from({ length: 61 }, (_, i) => point(i / 60));
  const steps = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  let left = (steps.reduce((a, b) => a + b, 0) * percent) / 100;
  const at = steps.findIndex((step) => (left -= step) <= 0);
  return at < 0 ? 570 : points[at + 1][0];
}

interface FlightRouteProps {
  /** Parte recorrida, de 0 a 100. */
  percent: number;
  /** balance: avance de la compensación. route: el trayecto entre dos aeropuertos. */
  tone: 'balance' | 'route';
  /** Lo que lee el lector de pantalla. Sin él, la escena es decorativa. */
  label?: string;
  start?: React.ReactNode;
  end?: React.ReactNode;
  className?: string;
}

/** Ruta de vuelo: el avión se detiene en el porcentaje real. */
const FlightRoute: React.FC<FlightRouteProps> = ({ percent, tone, label, start, end, className }) => {
  const v = Math.max(0, Math.min(100, percent || 0));
  const reach = v >= 100 ? Infinity : v > 0 ? planeX(v) : 0;
  const a11y = !label
    ? { 'aria-hidden': true }
    : tone === 'balance'
      ? { role: 'progressbar', 'aria-label': label, 'aria-valuenow': Math.round(v), 'aria-valuemin': 0, 'aria-valuemax': 100 }
      : { role: 'img', 'aria-label': label };

  return (
    <div className={className}>
      <div className="ctv-route ctv-route-sky" data-tone={tone} {...a11y}>
        <img src="/clips/metodologia.webp" alt="" width={1280} height={720} decoding="async" fetchPriority="high" />
        <svg viewBox="0 0 600 190" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          {tone === 'balance' && FOREST.map((tree, i) => (
            <g key={i} transform={`translate(${tree.x} 191) scale(${tree.s})`}>
              <path d={TREES[tree.kind]} className="ctv-route-tree" data-grown={tree.x <= reach || undefined} style={{ '--i': i } as React.CSSProperties} />
            </g>
          ))}
          <path className="ctv-route-case" d={PATH} />
          <path className="ctv-route-line" d={PATH} />
          {v > 0 && <path className="ctv-route-done" d={PATH} pathLength={100} style={{ strokeDasharray: `${v} 100` }} />}
          <circle className="ctv-route-stop" cx="30" cy="142" r="7" />
          <circle className="ctv-route-stop" cx="570" cy="142" r="7" />
          <g className="ctv-route-plane" style={{ offsetDistance: `${v}%` }}>
            <path d={PLANE} transform="scale(0.068) translate(-288 -256)" />
          </g>
        </svg>
      </div>
      {(start || end) && (
        <div className="mt-3 flex items-baseline justify-between gap-4 text-sm text-gray-600 tabular-nums">
          <div className="min-w-0">{start}</div>
          <div className="flex-shrink-0 text-right">{end}</div>
        </div>
      )}
    </div>
  );
};

export default FlightRoute;
