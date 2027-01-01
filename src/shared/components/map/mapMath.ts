/** Ancho del mundo en unidades del mapa. land.generated.ts usa la misma escala. */
export const WORLD = 16384;

/** Sobre esta latitud Mercator se estira sin límite; los vuelos polares se recortan aquí. */
const MAX_LAT = 82;

export interface MapPlace {
  code: string;
  lat: number;
  lon: number;
  name?: string;
}

export type Point = [x: number, y: number];

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/** Centro del encuadre en unidades del mapa y píxeles por unidad. */
export interface View {
  x: number;
  y: number;
  k: number;
}

const rad = (deg: number) => (deg * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

export function project(lat: number, lon: number): Point {
  const phi = rad(Math.max(-MAX_LAT, Math.min(MAX_LAT, lat)));
  return [
    ((lon + 180) / 360) * WORLD,
    WORLD / 2 - (WORLD / (2 * Math.PI)) * Math.log(Math.tan(Math.PI / 4 + phi / 2)),
  ];
}

/**
 * Ruta más corta entre dos puntos, ya proyectada. La longitud es continua: un
 * vuelo sobre el Pacífico puede salir del mundo por un lado, y el mapa repite
 * la tierra a ambos lados para que se vea entero.
 */
export function routePoints(from: MapPlace, to: MapPlace, steps = 64): Point[] {
  const [la1, lo1, la2, lo2] = [rad(from.lat), rad(from.lon), rad(to.lat), rad(to.lon)];
  const a = [Math.cos(la1) * Math.cos(lo1), Math.cos(la1) * Math.sin(lo1), Math.sin(la1)];
  const b = [Math.cos(la2) * Math.cos(lo2), Math.cos(la2) * Math.sin(lo2), Math.sin(la2)];
  const angle = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
  if (angle < 1e-6) return [project(from.lat, from.lon), project(to.lat, to.lon)];

  const points: Point[] = [];
  let prev = from.lon;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = Math.sin((1 - t) * angle) / Math.sin(angle);
    const q = Math.sin(t * angle) / Math.sin(angle);
    const v = a.map((c, j) => p * c + q * b[j]);
    let lon = deg(Math.atan2(v[1], v[0]));
    while (lon - prev > 180) lon -= 360;
    while (lon - prev < -180) lon += 360;
    prev = lon;
    points.push(project(deg(Math.atan2(v[2], Math.hypot(v[0], v[1]))), lon));
  }
  return points;
}

/** Mueve una ruta mundos enteros hasta dejar su centro lo más cerca posible de `x`. */
export function nearest(points: Point[], x: number): Point[] {
  const mid = points[Math.floor(points.length / 2)][0];
  const shift = Math.round((x - mid) / WORLD) * WORLD;
  return shift === 0 ? points : points.map(([px, py]) => [px + shift, py]);
}

export function boundsOf(points: Point[]): Bounds {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

/**
 * Encuadre que muestra `b` completo con `pad` píxeles libres por lado.
 * `minSpan` evita que una ruta corta se acerque hasta perder la costa.
 */
export function fitView(b: Bounds, width: number, height: number, pad: number, minSpan = 700): View {
  const w = Math.max(width - pad * 2, 1);
  const h = Math.max(height - pad * 2, 1);
  const k = Math.min(w / Math.max(b.maxX - b.minX, 1), h / Math.max(b.maxY - b.minY, 1), Math.min(w, h) / minSpan);
  return { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2, k };
}

/** Encuadre intermedio: el zoom avanza en proporción, no en píxeles. */
export function mixView(a: View, b: View, t: number): View {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    k: a.k * (b.k / a.k) ** t,
  };
}

/** Eurasia y África cruzan la línea de fecha: en land.generated.ts empiezan en -8990. */
const LAND_OVERHANG = 8990;

/** Repeticiones de la tierra que asoman en el encuadre (0 es la principal). */
export function worldCopies(view: View, width: number): number[] {
  const half = width / 2 / view.k;
  const first = Math.floor((view.x - half) / WORLD);
  const last = Math.floor((view.x + half + LAND_OVERHANG) / WORLD);
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}

const EARTH_KM = 40_075;
const SCALES_KM = [50, 100, 200, 500, 1000, 2000, 5000];

export interface GridLine {
  /** Posición en pantalla, en píxeles. */
  at: number;
  label: string;
}

const degreeLabel = (value: number, positive: string, negative: string) =>
  `${Math.abs(value)}°${value === 0 ? '' : ` ${value > 0 ? positive : negative}`}`;

/** Cuadrícula y escala de una carta para el encuadre dado. */
export function chartGrid(view: View, width: number, height: number) {
  const degreePx = (WORLD / 360) * view.k;
  const step = [2, 5, 10, 20, 30].find((s) => s * degreePx >= 90) ?? 30;
  const x = (px: number) => (px - width / 2) / view.k + view.x;
  const lonAt = (px: number) => (x(px) / WORLD) * 360 - 180;

  const meridians: GridLine[] = [];
  for (let lon = Math.ceil(lonAt(0) / step) * step; lon <= lonAt(width); lon += step) {
    const real = ((((lon + 180) % 360) + 360) % 360) - 180;
    meridians.push({ at: Math.round((project(0, lon)[0] - view.x) * view.k + width / 2), label: degreeLabel(real, 'E', 'O') });
  }
  const parallels: GridLine[] = [];
  for (let lat = -80; lat <= 80; lat += step) {
    const at = Math.round((project(lat, 0)[1] - view.y) * view.k + height / 2);
    if (at > 24 && at < height - 4) parallels.push({ at, label: degreeLabel(lat, 'N', 'S') });
  }

  // En Mercator la escala depende de la latitud: se mide en el centro del mapa.
  const lat = 2 * Math.atan(Math.exp(((WORLD / 2 - view.y) * 2 * Math.PI) / WORLD)) - Math.PI / 2;
  const pxPerKm = (WORLD * view.k) / (EARTH_KM * Math.cos(lat));
  const km = [...SCALES_KM].reverse().find((s) => s * pxPerKm <= 140) ?? SCALES_KM[0];
  return { meridians, parallels, scale: { km, px: Math.round(km * pxPerKm) } };
}
