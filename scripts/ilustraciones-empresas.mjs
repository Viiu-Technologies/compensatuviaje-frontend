/**
 * Ilustraciones del panel de empresas con el lenguaje de la carta de navegación:
 * mar, tierra y tinta del mapa de rutas, curvas de nivel y puntos de ruta.
 *
 * Uso: node scripts/ilustraciones-empresas.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { ringPath, rings, terrain } from './relieve.mjs';

const root = new URL('../', import.meta.url);
const [W, H] = [464, 400];
const INK = '#073d3d';
const SEA = '#dbe7e3';
const LAND = '#f5ecd9';
const PAPER = '#fffdf8';
const RELIEF = '#b9ae90';
const GREEN = '#2b8437';

const r = (n) => Math.round(n * 10) / 10;
const path = (d, { fill = 'none', stroke = INK, w = 2, more = '' } = {}) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${more}/>`;
const circle = (x, y, rad, { fill = 'none', stroke = INK, w = 2, more = '' } = {}) =>
  `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"${more}/>`;
const DASH = ' stroke-dasharray="8 7"';

const sheet = (bg) => `<rect width="${W}" height="${H}" fill="${bg}"/>`;
const grid = () => {
  let d = '';
  for (let x = 52; x < W; x += 90) d += `M${x} 0V${H}`;
  for (let y = 20; y < H; y += 90) d += `M0 ${y}H${W}`;
  return path(d, { w: 1, more: ' stroke-opacity="0.16"' });
};
const waypoint = (x, y, { fill = PAPER, k = 1 } = {}) => path(`M${x} ${r(y - 11 * k)}L${r(x + 10 * k)} ${r(y + 7 * k)}H${r(x - 10 * k)}Z`, { fill, w: 2.5 });
/** Línea de ruta con su borde de papel, como en el mapa. */
const route = (d, { w = 4, dash = false, on = LAND } = {}) => path(d, { stroke: on, w: w + 4 }) + path(d, { w, more: dash ? DASH : '' });

const relief = (hills, n = 7, { from = 0.1, paint } = {}) => {
  const z = terrain(hills);
  const max = Math.max(...hills.map(([x, y]) => z(x, y)));
  return Array.from({ length: n }, (_, i) =>
    rings(z, max * (from + (i / n) * (0.97 - from)), [-60, -60, W + 60, H + 60], 6)
      .map((ring) => path(ringPath(ring), { stroke: RELIEF, w: 1.2, ...paint?.(i) })).join('')).join('');
};

const compass = (x, y, rad) => {
  let ticks = '';
  for (let a = 0; a < 360; a += 15) {
    const [c, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
    const inner = a % 90 === 0 ? 0.8 : a % 45 === 0 ? 0.86 : 0.92;
    ticks += `M${r(x + c * rad * inner)} ${r(y + s * rad * inner)}L${r(x + c * rad)} ${r(y + s * rad)}`;
  }
  const n = rad * 0.66;
  const k = rad * 0.13;
  return circle(x, y, rad, { fill: PAPER }) + path(ticks, { w: 1.5 })
    + path(`M${x} ${r(y - n)}L${r(x + k)} ${y}H${r(x - k)}Z`, { fill: INK, w: 1.5 })
    + path(`M${x} ${r(y + n)}L${r(x + k)} ${y}H${r(x - k)}Z`, { fill: PAPER, w: 1.5 })
    + path(`M${r(x - n)} ${y}L${x} ${r(y - k)}V${r(y + k)}ZM${r(x + n)} ${y}L${x} ${r(y - k)}V${r(y + k)}Z`, { fill: PAPER, w: 1.5 });
};

/** Hoja con la esquina doblada. */
const page = (x, y, w, h, fold = 26) =>
  path(`M${x} ${y}H${x + w - fold}L${x + w} ${y + fold}V${y + h}H${x}Z`, { fill: PAPER, w: 2.5 })
  + path(`M${x + w - fold} ${y}V${y + fold}H${x + w}`, { fill: LAND, w: 2.5 });
const rule = (x, y, w, heavy) => path(`M${x} ${y}h${w}`, { w: heavy ? 6 : 3, more: heavy ? '' : ' stroke-opacity="0.45"' });

/** Costa real del mapa, solo los contornos que caen en el encuadre. */
const coast = (lat, lon, k) => {
  const WORLD = 16384;
  const project = (la, lo) => [((lo + 180) / 360) * WORLD, WORLD / 2 - (WORLD / (2 * Math.PI)) * Math.log(Math.tan(Math.PI / 4 + (la * Math.PI) / 360))];
  const [cx, cy] = project(lat, lon);
  const land = readFileSync(new URL('src/shared/components/map/land.generated.ts', root), 'utf8').match(/'(M[^']+)'/)[1];
  const at = (la, lo) => { const [x, y] = project(la, lo); return [r((x - cx) * k + W / 2), r((y - cy) * k + H / 2)]; };
  const d = land.match(/M[^Mz]*z/g).map((sub) => {
    const n = sub.match(/-?\d+/g).map(Number);
    let [x, y] = n;
    const p = [[x, y]];
    for (let i = 2; i < n.length; i += 2) { x += n[i]; y += n[i + 1]; p.push([x, y]); }
    return p.map(([a, b]) => [(a - cx) * k + W / 2, (b - cy) * k + H / 2]);
  }).filter((p) => {
    const [xs, ys] = [p.map((q) => q[0]), p.map((q) => q[1])];
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    return x1 > 0 && x0 < W && y1 > 0 && y0 < H && Math.max(x1 - x0, y1 - y0) > 4;
  }).map((p) => `M${p.map((q) => q.map(r).join(' ')).join('L')}Z`).join('');
  return { at, svg: path(d, { fill: LAND, stroke: '#a3ad98', w: 1.2 }) };
};

const scenes = {
  // El mapa de la empresa antes de su primera planilla: la base marcada y las rutas por trazar.
  'resumen-vacio': () => {
    const map = coast(-34, -61, 0.145);
    const [x, y] = map.at(-33.39, -70.79);
    const ends = [map.at(-12.02, -77.11), map.at(-23.43, -46.47), map.at(-53, -70.85)];
    return [
      sheet(SEA), map.svg, grid(),
      ...[40, 80, 120].map((rad) => circle(x, y, rad, { w: 1.2, more: ' stroke-opacity="0.45"' })),
      ...ends.map(([a, b]) => route(`M${x} ${y}Q${r((x + a) / 2 + (b - y) * 0.12)} ${r((y + b) / 2 - (a - x) * 0.12)} ${a} ${b}`, { w: 2.5, dash: true })),
      ...ends.map(([a, b]) => waypoint(a, b)),
      waypoint(x, y, { fill: INK, k: 1.35 }),
      compass(388, 300, 46),
    ].join('');
  },

  // Fondo del aviso cuando no hay rutas que mostrar: no lleva ninguna, para que nadie la tome por suya.
  'mapa-sin-rutas': () => [sheet(SEA), coast(-28, -62, 0.1).svg, grid()].join(''),

  // Cada fila de la planilla sale de la hoja convertida en ruta.
  manifiestos: () => {
    const rows = [[150, 372, 74, 5], [190, 412, 160, 8], [230, 350, 236, 3], [270, 398, 318, 5]];
    return [
      sheet(LAND), relief([[380, 120, 90, 90, 70], [420, 300, 70, 80, 70], [250, 380, 30, 80, 50]]), grid(),
      ...rows.map(([y, a, b, w]) => route(`M200 ${y}C270 ${y} ${a - 90} ${b} ${a} ${b}`, { w })),
      page(46, 86, 166, 228),
      rule(68, 116, 74, true),
      path('M46 138H212M100 138V314', { w: 1.5 }),
      ...rows.map(([y], i) => rule(64, y + 2, 22) + rule(114, y + 2, [62, 78, 54, 70][i]) + (i ? path(`M46 ${y - 20}H212`, { w: 1, more: ' stroke-opacity="0.3"' }) : '')),
      ...rows.map(([, a, b]) => waypoint(a, b)),
    ].join('');
  },

  // De la orden a la cumbre: dos puntos de control y el terreno que se compensa.
  ordenes: () => [
    sheet(LAND),
    relief([[338, 134, 100, 84, 70], [404, 196, 40, 60, 50], [90, 60, 32, 70, 50], [250, 380, 24, 90, 40]], 8,
      { paint: (i) => (i >= 4 ? { fill: GREEN, stroke: LAND, more: ' fill-opacity="0.9"' } : null) }),
    grid(),
    route('M150 292C190 330 236 322 250 274S286 196 336 132', { w: 4, dash: true }),
    page(48, 178, 116, 158, 22),
    rule(66, 210, 48, true), rule(66, 236, 76), rule(66, 256, 60), rule(66, 276, 70),
    path('M66 298H146', { w: 1.5 }), rule(104, 316, 42, true),
    waypoint(226, 309), waypoint(262, 236), waypoint(337, 130, { k: 1.3 }),
  ].join(''),

  // Viajes por tierra: las calles del equipo llegan a la base de la empresa.
  equipo: () => {
    const people = [[92, 84], [372, 72], [404, 250], [300, 338], [70, 290]];
    const person = ([x, y]) => circle(x, y, 23, { fill: PAPER, w: 2.5 }) + circle(x, y - 6, 6.5, { fill: INK, w: 0 }) + path(`M${x - 12} ${y + 12}a12 10 0 0 1 24 0Z`, { fill: INK, w: 1 });
    const street = 'M0 150H464M0 250H464M92 0V400M160 0V400M300 0V400M404 0V400M0 84H232M232 0V400M0 338H464M300 72H464';
    return [
      sheet(LAND), relief([[30, 30, 60, 90, 70], [450, 390, 70, 110, 80]], 6),
      path(street, { stroke: RELIEF, w: 11, more: ' stroke-opacity="0.45"' }), path(street, { stroke: PAPER, w: 8 }),
      route('M92 84V150H232V200', { w: 5, on: PAPER }), route('M372 72H300V150H232V200', { w: 3.5, on: PAPER }),
      route('M404 250H232V200', { w: 4, on: PAPER }), route('M300 338V250H232', { w: 2.5, on: PAPER }), route('M70 290V250H232', { w: 3, on: PAPER }),
      path('M200 168H264V232H200Z', { fill: INK }),
      path('M214 220V182H236V220M236 194H250V220M210 220H254M221 190H229M221 199H229M221 208H229', { stroke: PAPER, w: 2.5 }),
      ...people.map(person),
    ].join('');
  },

  // El documento queda sellado con la rosa de los vientos.
  documentos: () => [
    sheet(SEA), relief([[90, 330, 80, 120, 90], [420, 70, 70, 100, 80]], 7, { paint: (i) => (i === 0 ? { fill: LAND, stroke: '#a3ad98' } : null) }), grid(),
    path('M116 76H300V344H116Z', { fill: LAND, w: 2.5 }),
    page(134, 54, 196, 268, 32),
    rule(160, 96, 84, true), rule(160, 128, 142), rule(160, 150, 128), rule(160, 172, 142), rule(160, 194, 96),
    path('M160 282q14 -22 22 -4t20 -6t18 2', { w: 2.5 }), path('M160 296H232', { w: 1.5 }),
    compass(304, 274, 52),
  ].join(''),

  // El certificado: la cumbre compensada y su sello.
  certificados: () => [
    sheet(SEA), grid(),
    path('M44 62H420V338H44Z', { fill: PAPER, w: 2.5 }), path('M56 74H408V326H56Z', { w: 1.2 }),
    relief([[232, 196, 100, 88, 52], [300, 226, 40, 60, 34]], 7, { from: 0.34, paint: (i) => (i >= 3 ? { fill: GREEN, stroke: PAPER, more: ' fill-opacity="0.9"' } : null) }),
    waypoint(232, 190, { k: 1.2 }),
    rule(160, 102, 144, true), rule(80, 290, 84), rule(80, 306, 60),
    compass(370, 290, 40),
  ].join(''),

  // Fondo del certificado: relieve tenue que no compite con el texto.
  'certificado-relieve': () => relief([[270, 190, 100, 105, 80], [350, 270, 62, 60, 62], [190, 275, 40, 62, 46]], 10),

  // Tres cumbres vistas de frente, cada una con su punto de altura.
  ranking: () => {
    const z = terrain([[232, 176, 118, 62, 70], [102, 190, 80, 54, 60], [366, 196, 62, 54, 60]], 0.62);
    const view = ([x, y], h) => [x, 196 + y * 0.5 - h * 1.55];
    const n = 12;
    const level = (i) => 12 + i * 9.6;
    const layers = Array.from({ length: n }, (_, i) => {
      const h = level(i);
      return rings(z, h, [-80, -60, W + 80, H + 40], 5).map((ring) => path(ringPath(ring, (p) => view(p, h)), { fill: LAND, stroke: INK, w: 1.3 })).join('');
    }).join('');
    const digits = { 1: 'M-5 -5L1 -10V10', 2: 'M-6 -6C-5 -12 6 -12 6 -5C6 1 -6 4 -6 10H7', 3: 'M-6 -9H5L-1 -2C9 -2 8 10 -1 10C-4 10 -6 9 -7 7' };
    const flag = (cx, cy, place) => {
      let best = [cx, cy];
      for (let a = -24; a <= 24; a += 3) for (let b = -24; b <= 24; b += 3) if (z(cx + a, cy + b) > z(...best)) best = [cx + a, cy + b];
      const top = level(Math.floor((z(...best) - level(0)) / 9.6));
      const [x, y] = view(best, top).map(Math.round);
      return path(`M${x} ${y + 4}V${y - 62}`, { w: 3 }) + path(`M${x} ${y - 62}H${x + 46}L${x + 36} ${y - 44}L${x + 46} ${y - 26}H${x}Z`, { fill: place === 1 ? INK : PAPER, w: 2.5 })
        + `<g transform="translate(${x + 18} ${y - 44})">${path(digits[place], { stroke: place === 1 ? PAPER : INK, w: 3.5 })}</g>` + waypoint(x, y, { k: 0.8 });
    };
    return [sheet(SEA), grid(), layers, flag(232, 176, 1), flag(102, 190, 2), flag(366, 196, 3)].join('');
  },
};

for (const [name, draw] of Object.entries(scenes)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${draw()}</svg>\n`;
  writeFileSync(new URL(`public/images/empresas/${name}.svg`, root), svg);
}
