import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { FaPlane } from 'react-icons/fa';
import {
  WORLD, boundsOf, chartGrid, fitView, mixView, nearest, project, routePoints, worldCopies,
  type MapPlace, type Point, type View,
} from './mapMath';
import './RouteMap.css';

export type { MapPlace } from './mapMath';

export interface MapRoute {
  id: string;
  from: MapPlace;
  to: MapPlace;
  /** plan: vuelo que se está calculando. done: compensado. pending: por compensar. */
  /** flown: vuelo ya registrado, sin decir si está compensado. */
  tone: 'plan' | 'done' | 'pending' | 'flown';
  /** Grosor de la línea en píxeles. */
  width?: number;
}

interface RouteMapProps {
  routes: MapRoute[];
  /** Aeropuertos sueltos, p. ej. el origen cuando todavía no hay destino. */
  places?: MapPlace[];
  selectedId?: string | null;
  /** Solo para puntero: quien lo use ofrece la misma elección con botones. */
  onSelect?: (id: string) => void;
  /** Descripción para lectores de pantalla. */
  label: string;
  className?: string;
  /** Carta de navegación: meridianos, paralelos, escala y puntos de ruta en triángulo. */
  chart?: boolean;
}

/** Sudamérica, con Chile entero: lo que se ve antes de elegir una ruta. */
const HOME = boundsOf([project(12, -84), project(-56, -36)]);
const HOME_X = project(0, -70)[0];
const VIEW_MS = 700;
const PLANE_MS = 1100;

const NO_PLACES: MapPlace[] = [];

const easeOut = (t: number) => 1 - (1 - t) ** 3;
const prefersStill = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;

let landCache: string | null = null;

/** El contorno pesa más que el resto del mapa: se pide aparte y una sola vez. */
function useLand() {
  const [land, setLand] = useState(landCache);
  useEffect(() => {
    if (landCache) return;
    let active = true;
    import('./land.generated')
      .then((m) => {
        landCache = m.LAND_PATH;
        if (active) setLand(landCache);
      })
      .catch(() => { /* Sin contorno, la ruta y sus nombres se siguen leyendo. */ });
    return () => { active = false; };
  }, []);
  return land;
}

const Land = memo(({ d, copies }: { d: string; copies: string }) => (
  <>
    {copies.split(',').map((n) => (
      <path key={n} d={d} transform={`translate(${Number(n) * WORLD} 0)`} className="ctv-map-land" vectorEffect="non-scaling-stroke" />
    ))}
  </>
));
Land.displayName = 'Land';

/** Cuadrícula de la carta: un paralelo y un meridiano cada pocos grados, y la escala real en el centro. */
const ChartGrid = ({ view, width, height }: { view: View; width: number; height: number }) => {
  const grid = chartGrid(view, width, height);
  return (
    <g className="ctv-map-grid" aria-hidden="true">
      {grid.meridians.map((m) => (
        <g key={m.label + m.at}>
          <path d={`M${m.at} 0V${height}`} />
          <text x={m.at + 5} y={14}>{m.label}</text>
        </g>
      ))}
      {grid.parallels.map((p) => (
        <g key={p.label}>
          <path d={`M0 ${p.at}H${width}`} />
          <text x={6} y={p.at - 5}>{p.label}</text>
        </g>
      ))}
      <g className="ctv-map-scale" transform={`translate(${width - grid.scale.px - 16} ${height - 16})`}>
        <path d={`M0 -6V0H${grid.scale.px}V-6`} />
        <text x={grid.scale.px / 2} y={-6}>{grid.scale.km.toLocaleString('es-CL')} km</text>
      </g>
    </g>
  );
};

interface LabelBox { x: number; y: number; w: number; h: number }
const overlaps = (a: LabelBox, b: LabelBox) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

interface Dot { code: string; name: string; at: Point; away: number; weight: number }

/** Coloca cada nombre donde no choque con otro; el que no cabe se omite. */
function placeLabels(dots: (Dot & { sx: number; sy: number })[], width: number, height: number) {
  const taken: LabelBox[] = dots.map((d) => ({ x: d.sx - 6, y: d.sy - 6, w: 12, h: 12 }));
  return [...dots].sort((a, b) => b.weight - a.weight).flatMap((d) => {
    const w = d.name.length * 7 + 4;
    const right = { x: d.sx + 10, y: d.sy - 9, w, h: 18 };
    const left = { x: d.sx - 10 - w, y: d.sy - 9, w, h: 18 };
    const above = { x: d.sx - w / 2, y: d.sy - 28, w, h: 18 };
    const below = { x: d.sx - w / 2, y: d.sy + 10, w, h: 18 };
    const options = d.away < 0 ? [left, right, above, below] : [right, left, above, below];
    const box = options.find((o) =>
      o.x > 4 && o.y > 4 && o.x + o.w < width - 4 && o.y + o.h < height - 4 && !taken.some((t) => overlaps(o, t)));
    if (!box) return [];
    taken.push(box);
    return [{ code: d.code, name: d.name, x: box.x + box.w / 2, y: box.y + 13 }];
  });
}

/**
 * Mapa de rutas aéreas. Dibuja solo la costa, sin fronteras: lo que importa
 * es el recorrido. Se acerca a la ruta elegida o muestra todas.
 */
export default function RouteMap({ routes, places = NO_PLACES, selectedId, onSelect, label, className = '', chart = false }: RouteMapProps) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState<View | null>(null);
  const [flown, setFlown] = useState(0.5);
  const current = useRef<{ view: View; w: number; h: number } | null>(null);
  const land = useLand();

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const lines = useMemo(
    () => routes.map((r) => ({ ...r, points: nearest(routePoints(r.from, r.to), HOME_X) })),
    [routes],
  );
  const chosen = lines.find((l) => l.id === selectedId);
  // Un aeropuerto con ruta ya tiene su punto, quizás en otra copia del mundo.
  const loose = useMemo(
    () => places.filter((p) => !routes.some((r) => r.from.code === p.code || r.to.code === p.code)),
    [places, routes],
  );

  const target = useMemo(() => {
    if (!size.w || !size.h) return null;
    const points = chosen
      ? chosen.points
      : [...lines.flatMap((l) => l.points), ...loose.map((p) => project(p.lat, p.lon))];
    const pad = Math.min(56, size.w * 0.12, size.h * 0.16);
    if (points.length === 0) return fitView(HOME, size.w, size.h, 8);
    return fitView(boundsOf(points), size.w, size.h, pad, lines.length ? 700 : 2200);
  }, [size, lines, chosen, loose]);

  useEffect(() => {
    if (!target) return;
    const from = current.current;
    const show = (v: View) => {
      current.current = { view: v, w: size.w, h: size.h };
      setView(v);
    };
    const resized = from && (from.w !== size.w || from.h !== size.h);
    if (!from || resized || prefersStill()) {
      show(target);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(Math.max(now - start, 0) / VIEW_MS, 1);
      show(t === 1 ? target : mixView(from.view, target, easeOut(t)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, size]);

  // El avión acompaña la ruta que se calcula y se detiene a mitad de camino.
  const plan = lines.find((l) => l.tone === 'plan');
  const planId = plan?.id;
  useEffect(() => {
    if (!planId || prefersStill()) {
      setFlown(0.5);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(Math.max(now - start, 0) / PLANE_MS, 1);
      setFlown(easeOut(t) / 2);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [planId]);

  const dots = useMemo(() => {
    const found = new Map<string, Dot>();
    const add = (p: MapPlace, at: Point, away: number, weight: number) => {
      const key = `${p.code}:${Math.round(at[0] / WORLD)}`;
      const known = found.get(key);
      if (known) known.weight += weight;
      else found.set(key, { code: p.code, name: p.name || p.code, at, away, weight });
    };
    for (const l of lines) {
      const a = l.points[0];
      const b = l.points[l.points.length - 1];
      const weight = l.id === selectedId ? 1000 : 1;
      add(l.from, a, Math.sign(a[0] - b[0]), weight);
      add(l.to, b, Math.sign(b[0] - a[0]), weight);
    }
    for (const p of loose) add(p, project(p.lat, p.lon), 1, 1);
    return [...found.values()];
  }, [lines, loose, selectedId]);

  const toScreen = (p: Point): Point =>
    view ? [(p[0] - view.x) * view.k + size.w / 2, (p[1] - view.y) * view.k + size.h / 2] : [0, 0];
  const pathOf = (points: Point[]) =>
    points.map((p, i) => {
      const [x, y] = toScreen(p);
      return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join('');

  const inChosen = (code: string) => !chosen || chosen.from.code === code || chosen.to.code === code;
  const screenDots = dots.filter((d) => inChosen(d.code)).map((d) => {
    const [sx, sy] = toScreen(d.at);
    return { ...d, sx, sy };
  });

  let plane: { x: number; y: number; angle: number } | null = null;
  if (plan && view) {
    const at = flown * (plan.points.length - 1);
    const i = Math.min(Math.floor(at), plan.points.length - 2);
    const [x1, y1] = toScreen(plan.points[i]);
    const [x2, y2] = toScreen(plan.points[i + 1]);
    const t = at - i;
    plane = { x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t, angle: (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI };
  }

  return (
    <div ref={box} className={`ctv-map ${className}`} data-chart={chart || undefined}>
      {view && (
        <svg role="img" aria-label={label} width={size.w} height={size.h}>
          {land && (
            <g transform={`translate(${size.w / 2} ${size.h / 2}) scale(${view.k}) translate(${-view.x} ${-view.y})`}>
              <Land d={land} copies={worldCopies(view, size.w).join()} />
            </g>
          )}
          {chart && <ChartGrid view={view} width={size.w} height={size.h} />}
          {[...lines].sort((a, b) => Number(a.id === selectedId) - Number(b.id === selectedId)).map((l, i) => {
            const d = pathOf(l.points);
            return (
              <g
                key={l.id}
                className="ctv-map-route"
                data-tone={l.tone}
                data-off={chosen && l.id !== selectedId ? true : undefined}
                onClick={onSelect ? () => onSelect(l.id) : undefined}
                style={l.width ? ({ '--w': `${l.width}px`, '--i': i } as React.CSSProperties) : undefined}
              >
                <path d={d} className="ctv-map-casing" />
                <path d={d} className="ctv-map-line" pathLength={l.tone === 'plan' || l.tone === 'flown' ? 1 : undefined} />
                {onSelect && <path d={d} className="ctv-map-hit" />}
              </g>
            );
          })}
          {screenDots.map((d) => chart ? (
            <path key={`${d.code}${d.at[0]}`} d="M0 -7.5L7 5H-7Z" transform={`translate(${d.sx} ${d.sy})`} className="ctv-map-dot" />
          ) : (
            <circle key={`${d.code}${d.at[0]}`} cx={d.sx} cy={d.sy} r={4.5} className="ctv-map-dot" />
          ))}
          {plane && (
            <g transform={`translate(${plane.x} ${plane.y}) rotate(${plane.angle})`} className="ctv-map-plane">
              <circle r={14} />
              <FaPlane x={-8} y={-8} width={16} height={16} />
            </g>
          )}
          {placeLabels(screenDots, size.w, size.h).map((l) => (
            <text key={`${l.code}${l.x}`} x={l.x} y={l.y} className="ctv-map-label">{l.name}</text>
          ))}
        </svg>
      )}
    </div>
  );
}
