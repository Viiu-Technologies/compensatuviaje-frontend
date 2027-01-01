/**
 * Ilustraciones isométricas del panel de empresas, de la misma familia que las
 * insignias (backend, src/modules/public/og/badgeArt.js): placa achaflanada,
 * bloque de tierra y el objeto encima. Luz desde arriba a la izquierda.
 *
 * Uso: node scripts/ilustraciones-empresas.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'images', 'empresas');
const [CX, CY] = [130, 104];
const r = (n) => Math.round(n * 10) / 10;
const iso = ([x, y, z = 0]) => [CX + (x - y) * 0.866, CY + (x + y) * 0.5 - z];
const pts = (list) => list.map((p) => iso(p).map(r).join(',')).join(' ');

const poly = (list, fill, edge, w = 0.5) =>
  `<polygon points="${pts(list)}" fill="${fill}"${edge ? ` stroke="${edge}" stroke-width="${w}" stroke-linejoin="round"` : ''}/>`;
const line = (list, stroke, w = 0.8, extra = '') =>
  `<polyline points="${pts(list)}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const disc = (x, y, z, rad, fill, edge) => {
  const [cx, cy] = iso([x, y, z]).map(r);
  return `<ellipse cx="${cx}" cy="${cy}" rx="${r(rad * 1.22)}" ry="${r(rad * 0.71)}" fill="${fill}"${edge ? ` stroke="${edge}" stroke-width="0.5"` : ''}/>`;
};
const ball = (x, y, z, rad, fill, edge) => {
  const [cx, cy] = iso([x, y, z]).map(r);
  return `<circle cx="${cx}" cy="${cy}" r="${rad}" fill="${fill}"${edge ? ` stroke="${edge}" stroke-width="0.5"` : ''}/>`;
};

/** Cara visible según su normal: la que mira a la izquierda es media y la derecha, oscura. */
const faceTone = (c, nx, ny) => (ny > nx * 1.6 ? c.left : nx > ny * 1.6 ? c.right : c.mid ?? c.left);

/** Cuerpo entre dos contornos (puntos en el mismo orden) a alturas z0 y z1. */
const loft = (a, z0, b, z1, c) => {
  const area = a.reduce((s, [x, y], i) => { const [u, v] = a[(i + 1) % a.length]; return s + x * v - u * y; }, 0);
  const sides = a.map((p, i) => {
    const q = a[(i + 1) % a.length];
    const sign = area > 0 ? 1 : -1;
    const [nx, ny] = [(q[1] - p[1]) * sign, (p[0] - q[0]) * sign];
    if (nx + ny <= 0.001) return null;
    const j = (i + 1) % a.length;
    return { depth: p[0] + p[1] + q[0] + q[1], svg: poly([[...b[i], z1], [...b[j], z1], [...q, z0], [...p, z0]], faceTone(c, nx, ny), c.edge, c.w) };
  }).filter(Boolean).sort((m, n) => m.depth - n.depth).map((s) => s.svg).join('');
  return sides + poly(b.map((p) => [...p, z1]), c.top, c.edge, c.w);
};
const rect = (x, y, w, d) => [[x, y], [x + w, y], [x + w, y + d], [x, y + d]];
const cut = (x, y, w, d, k) => [[x + k, y], [x + w - k, y], [x + w, y + k], [x + w, y + d - k], [x + w - k, y + d], [x + k, y + d], [x, y + d - k], [x, y + k]];
const ngon = (x, y, rad, n = 8, turn = Math.PI / 8) =>
  Array.from({ length: n }, (_, i) => [x + rad * Math.cos(turn + (i * 2 * Math.PI) / n), y + rad * Math.sin(turn + (i * 2 * Math.PI) / n)]);
const box = (x, y, z, w, d, h, c) => loft(rect(x, y, w, d), z, rect(x, y, w, d), z + h, c);

const INK = '#0B3A38';
const PLATE = { top: '#8FC7BF', left: '#3F8A82', mid: '#2F746D', right: '#1F5B56', edge: INK };
const SOIL = { top: '#8A5A3B', left: '#7A4B2E', mid: '#6B4028', right: '#5A3420', edge: '#3E2415' };
const GRASS = { top: '#7BD65A', left: '#4FAE3A', mid: '#429A32', right: '#35862A', edge: '#1F5F1A' };
const WALL = { top: '#FFFFFF', left: '#EEF3F1', mid: '#D6E1DE', right: '#B5C6C2', edge: '#3F5E5B' };
const TEAL = { top: '#2A7F78', left: '#14625D', mid: '#0B5350', right: '#073D3D', edge: '#012120' };
const ORANGE = { top: '#FFB366', left: '#F28C38', mid: '#DB7423', right: '#B85A17', edge: '#6E3416' };
const GLASS = { top: '#BFE6F5', left: '#7CC4E0', mid: '#4FA3C7', right: '#2C7CA3', edge: '#0B3C63' };
const METAL = { top: '#E7ECEB', left: '#B9C5C3', mid: '#94A4A3', right: '#6E817F', edge: '#304544' };

const H = 52;

const ground = () => {
  const bolts = [[-H - 3, -H - 3], [H + 3, -H - 3], [H + 3, H + 3], [-H - 3, H + 3]]
    .map(([x, y]) => disc(x * 0.985, y * 0.985, -12, 1.5, '#3F8A82', INK) + line([[x * 0.985 - 0.9, y * 0.985, -12], [x * 0.985 + 0.9, y * 0.985, -12]], '#DDF1EC', 0.5)).join('');
  const P = H + 10;
  const stones = [[-38, H], [-12, H], [22, H], [H, -30], [H, 4], [H, 34]].map(([x, y], i) => {
    const z = i % 2 ? -7 : -5;
    return y === H
      ? poly([[x, H, z], [x + 5, H, z + 1], [x + 6, H, z - 2], [x + 1, H, z - 3]], '#A8A29E', '#57534E', 0.3)
      : poly([[H, y, z], [H, y + 5, z + 1], [H, y + 6, z - 2], [H, y + 1, z - 3]], '#857E78', '#57534E', 0.3);
  }).join('');
  // Borde inferior irregular del césped sobre la tierra.
  const drip = (side) => {
    const edge = [];
    for (let i = 0; i <= 13; i += 1) edge.push([-H + (i * 2 * H) / 13, [-3.4, -5.2, -4, -5.8][i % 4]]);
    const at = (u, z) => (side === 'left' ? [u, H, z] : [H, u, z]);
    return poly([at(-H, 0), at(H, 0), ...edge.reverse().map(([u, z]) => at(u, z))], side === 'left' ? GRASS.left : GRASS.right, GRASS.edge, 0.3);
  };
  return [
    poly(cut(-P - 1, -P - 1, 2 * P + 2, 2 * P + 2, 10).map(([x, y]) => [x + 2, y + 2, -22]), '#012120').replace('/>', ' opacity="0.12"/>'),
    loft(cut(-P, -P, 2 * P, 2 * P, 9), -19, cut(-P, -P, 2 * P, 2 * P, 9), -12, PLATE),
    line([...cut(-P + 3, -P + 3, 2 * P - 6, 2 * P - 6, 8), [-P + 11, -P + 3]].map(([x, y]) => [x, y, -12]), '#3F8A82', 0.6),
    bolts,
    box(-H, -H, -12, 2 * H, 2 * H, 12, { ...SOIL, top: GRASS.top }),
    stones, drip('left'), drip('right'),
    line([[-H, H, 0], [H, H, 0], [H, -H, 0]], '#B4F08F', 0.8),
  ].join('');
};

const pine = (x, y, h) => {
  const tier = (z, rad, top, c) => loft(ngon(x, y, rad, 8), z, ngon(x, y, 0.4, 8), top, c);
  const c = { top: '#98E375', left: '#5DBD54', mid: '#3FA34D', right: '#23722F', edge: '#1D5E27', w: 0.25 };
  return disc(x + 1, y + 1, 0, h * 0.3, '#35862A') + box(x - 1, y - 1, 0, 2, 2, 3, { ...SOIL, w: 0.25 })
    + tier(2.5, h * 0.27, h * 0.62, c) + tier(h * 0.36, h * 0.2, h, c);
};
const tuft = (x, y) => line([[x - 1, y, 0], [x - 1.4, y, 3]], '#2E7A24', 0.7) + line([[x, y, 0], [x, y, 4.2]], '#2E7A24', 0.7) + line([[x + 1, y, 0], [x + 1.6, y, 2.8]], '#2E7A24', 0.7);

const runway = (y0, d) => {
  const out = [
    poly([[-H, y0 - 1.6, 0], [H, y0 - 1.6, 0], [H, y0 + d + 1.6, 0], [-H, y0 + d + 1.6, 0]], '#C7D3D0', '#7E9491', 0.3),
    poly([[-H, y0, 0], [H, y0, 0], [H, y0 + d, 0], [-H, y0 + d, 0]], '#57636A', '#2F3A40', 0.4),
    poly([[H, y0 - 1.6, 0], [H, y0 + d + 1.6, 0], [H, y0 + d + 1.6, -2], [H, y0 - 1.6, -2]], '#39444A', '#2F3A40', 0.3),
  ];
  for (let i = 0; i < 6; i += 1) out.push(poly(rect(-44 + i * 15, y0 + d / 2 - 0.8, 8, 1.6).map((p) => [...p, 0]), '#F7FAF8'));
  for (let i = 0; i < 4; i += 1) {
    out.push(poly(rect(H - 8, y0 + 2 + i * ((d - 3) / 4), 6, 1.6).map((p) => [...p, 0]), '#F7FAF8'));
  }
  for (let i = 0; i < 8; i += 1) {
    const x = -46 + i * 13;
    out.push(ball(x, y0 - 2.8, 0.8, 0.9, '#FFE27A', '#6B4A05'));
  }
  return out.join('');
};

const windsock = (x, y) => [
  disc(x, y, 0, 2, '#94A4A3', '#304544'),
  line([[x, y, 0], [x, y, 20]], '#304544', 1.5), line([[x, y, 0], [x, y, 20]], '#E7ECEB', 0.7),
  ...[0, 1, 2, 3].map((i) => {
    const [a, b] = [2 - i * 0.28, 2 - (i + 1) * 0.28];
    return poly([[x + i * 3.2, y, 19 + a - i * 0.5], [x + (i + 1) * 3.2, y, 18.5 + b - i * 0.5], [x + (i + 1) * 3.2, y, 18.5 - b - i * 0.5], [x + i * 3.2, y, 19 - a - i * 0.5]], i % 2 ? '#FFFFFF' : '#F28C38', '#6E3416', 0.35);
  }),
].join('');

/** Torre de control con edificio al pie. El centro de la torre es (x, y). */
const tower = (x, y) => {
  const win = (px, py, z, w, h, side) => (side === 'left'
    ? poly([[px, py, z], [px + w, py, z], [px + w, py, z + h], [px, py, z + h]], '#4FA3C7', '#0B3C63', 0.35) + line([[px + 0.6, py, z + h - 0.8], [px + w - 0.6, py, z + h - 0.8]], '#DDF2FF', 0.5)
    : poly([[px, py, z], [px, py + w, z], [px, py + w, z + h], [px, py, z + h]], '#2C7CA3', '#0B3C63', 0.35));
  const shaft = ngon(x, y, 6.4);
  const cabLow = ngon(x, y, 9.5);
  const cabTop = ngon(x, y, 12.2);
  const mullions = cabLow.map((p, i) => ({ p, q: cabTop[i] })).filter(({ p }) => p[0] - x + p[1] - y > -4)
    .map(({ p, q }) => line([[...p, 56], [...q, 65]], '#F7FAF8', 0.9)).join('');
  return [
    poly([[x + 7, y - 6, 0], [x + 15, y - 2, 0], [x + 15, y + 7, 0], [x + 7, y + 8, 0]], '#35862A'),
    loft(ngon(x, y, 8.6), 0, ngon(x, y, 8.2), 3, METAL),
    loft(ngon(x, y, 7.4), 3, shaft, 46, WALL),
    ...[12, 22, 32].map((z) => win(x - 1.9, y + 6.2, z, 3.8, 4.6, 'left')),
    loft(ngon(x, y, 6.9), 38, ngon(x, y, 6.9), 41, TEAL),
    loft(shaft, 46, ngon(x, y, 11.4), 52, METAL),
    loft(ngon(x, y, 12.4), 52, ngon(x, y, 12.4), 54, TEAL),
    loft(cabLow, 54, cabLow, 56, WALL),
    loft(cabLow, 56, cabTop, 65, GLASS),
    mullions,
    loft(ngon(x, y, 13.6), 65, ngon(x, y, 13.6), 67.4, TEAL),
    loft(ngon(x, y, 9), 67.4, ngon(x, y, 7.6), 70, WALL),
    loft(ngon(x - 2, y + 1, 2.6), 70, ngon(x - 2, y + 1, 2.6), 73, METAL),
    line([[x + 3, y - 1, 70], [x + 3, y - 1, 86]], '#304544', 1.3),
    line([[x + 3, y - 1, 70], [x + 3, y - 1, 86]], '#E7ECEB', 0.5),
    line([[x + 0.6, y - 1, 79], [x + 5.4, y - 1, 79]], '#304544', 0.7),
    line([[x + 1.4, y - 1, 82], [x + 4.6, y - 1, 82]], '#304544', 0.7),
    ball(x + 3, y - 1, 87, 1.5, '#F28C38', '#6E3416'),
  ].join('');
};

const terminal = (x, y) => {
  const [w, d, h] = [30, 17, 11];
  const panes = [];
  for (let i = 0; i < 4; i += 1) {
    panes.push(poly([[x + 2 + i * 5, y + d, 2.6], [x + 6 + i * 5, y + d, 2.6], [x + 6 + i * 5, y + d, 8.4], [x + 2 + i * 5, y + d, 8.4]], '#7CC4E0', '#0B3C63', 0.35));
    panes.push(line([[x + 2.7 + i * 5, y + d, 7.6], [x + 5.2 + i * 5, y + d, 7.6]], '#DDF2FF', 0.5));
  }
  return [
    poly([[x + w, y, 0], [x + w + 6, y + 4, 0], [x + w + 6, y + d + 1, 0], [x + w, y + d, 0]], '#35862A'),
    box(x, y, 0, w, d, h, WALL),
    box(x - 1, y - 1, h, w + 2, d + 2, 1.8, TEAL),
    ...panes,
    poly([[x + 23.5, y + d, 0], [x + 27.5, y + d, 0], [x + 27.5, y + d, 7.4], [x + 23.5, y + d, 7.4]], '#14625D', '#012120', 0.4),
    ball(x + 26.6, y + d, 3.6, 0.45, '#FFE27A'),
    poly([[x + w, y + 3, 3.4], [x + w, y + 14, 3.4], [x + w, y + 14, 8.2], [x + w, y + 3, 8.2]], '#2C7CA3', '#0B3C63', 0.35),
    line([[x + w, y + 6.7, 3.4], [x + w, y + 6.7, 8.2]], '#D6E1DE', 0.6), line([[x + w, y + 10.4, 3.4], [x + w, y + 10.4, 8.2]], '#D6E1DE', 0.6),
    box(x + 5, y + 4, h + 1.8, 7, 6, 3, METAL),
    ...[0, 1, 2].map((i) => line([[x + 6.4 + i * 2, y + 10, h + 2.6], [x + 6.4 + i * 2, y + 10, h + 4]], '#304544', 0.4)),
    disc(x + 21, y + 7, h + 1.8, 2.4, '#B9C5C3', '#304544'),
  ].join('');
};

const PAPER = { top: '#FFFFFF', left: '#E4ECEA', mid: '#D6E1DE', right: '#C2D0CD', edge: '#3F5E5B' };
const WOOD = { top: '#D9A878', left: '#B98150', mid: '#A87142', right: '#8C5A33', edge: '#4A2C17' };
const DARK = { top: '#4A565C', left: '#39444A', mid: '#2F3A40', right: '#232C31', edge: '#12181B' };
const CONCRETE = { top: '#D6E1DE', left: '#A9B8B5', mid: '#94A4A3', right: '#7E9491', edge: '#3F5E5B' };
const flat = (x, y, w, d, z, fill, edge, lw = 0.3) => poly(rect(x, y, w, d).map((p) => [...p, z]), fill, edge, lw);
const faceL = (x, y, w, z, h, fill, edge, lw = 0.35) => poly([[x, y, z], [x + w, y, z], [x + w, y, z + h], [x, y, z + h]], fill, edge, lw);
const faceR = (x, y, d, z, h, fill, edge, lw = 0.35) => poly([[x, y, z], [x, y + d, z], [x, y + d, z + h], [x, y, z + h]], fill, edge, lw);
const shade = (x, y, w, d, z = 0, fill = '#35862A') => flat(x, y, w, d, z, fill);

/** Rueda vista desde la cara izquierda (plano y) o derecha (plano x). */
const wheel = (x, y, z, rad, side = 'left') => {
  const ring = (k, off = 0) => Array.from({ length: 18 }, (_, i) => {
    const a = (i * Math.PI) / 9;
    return side === 'left' ? [x + Math.cos(a) * rad * k, y + off, z + Math.sin(a) * rad * k] : [x + off, y + Math.cos(a) * rad * k, z + Math.sin(a) * rad * k];
  });
  return poly(ring(1), '#232C31', '#12181B', 0.4) + poly(ring(0.56, 0.1), '#B9C5C3', '#304544', 0.35) + poly(ring(0.2, 0.2), '#304544');
};

/** Avión estacionado a lo largo de x, con la nariz hacia +x. */
const airplane = (x, y) => {
  const body = { ...WALL, w: 0.35 };
  const ringAt = (px, rad, z) => Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8; return [px, y + Math.cos(a) * rad, z + Math.sin(a) * rad]; });
  const Z = 11;
  const stations = [[-31, 0.9, Z + 3.4], [-25, 2.7, Z + 1.9], [-15, 4.9, Z + 0.3], [18, 5.1, Z], [25, 4.4, Z - 0.3], [29.5, 2.7, Z - 0.9], [31.5, 0.7, Z - 1.3]];
  const skin = [];
  for (let s = 0; s < stations.length - 1; s += 1) {
    const [a, b] = [ringAt(x + stations[s][0], stations[s][1], stations[s][2]), ringAt(x + stations[s + 1][0], stations[s + 1][1], stations[s + 1][2])];
    for (let i = 0; i < 16; i += 1) {
      const j = (i + 1) % 16;
      const mid = ((i + 0.5) * Math.PI) / 8;
      const [ny, nz] = [Math.cos(mid), Math.sin(mid)];
      if (ny + nz * 0.9 < -0.25) continue;
      const light = nz * 0.75 + ny * 0.25;
      const tone = light > 0.62 ? '#FFFFFF' : light > 0.3 ? '#F4F8F6' : light > 0 ? '#E1EAE7' : light > -0.35 ? '#2A7F78' : '#14625D';
      skin.push(poly([a[i], b[i], b[j], a[j]], tone, tone, 0.3));
    }
  }
  const wing = (dir) => {
    const root = y + dir * 3.6;
    const tip = y + dir * 32;
    const top = [[x + 9, root, Z - 1.6], [x - 7, tip, Z + 1.2], [x - 12, tip, Z + 1.2], [x - 7, root, Z - 1.6]];
    return poly(top.map(([a, b, c]) => [a, b, c - 1]), '#6E817F', '#304544', 0.35) + poly(top, '#D6E1DE', '#3F5E5B', 0.45)
      + line([[x - 5.6, root, Z - 1.6], [x - 11, tip, Z + 1.2]], '#94A4A3', 0.5)
      + poly([top[1], top[2], [x - 12.6, tip + dir * 0.4, Z + 5], [x - 10, tip + dir * 0.4, Z + 5]], '#F28C38', '#6E3416', 0.35);
  };
  const engine = (dir) => {
    const ey = y + dir * 14;
    return loft(ngon(0, 0, 2.6, 10).map(([a, b]) => [x + 1 + a * 1.7, ey + b * 0.9]), Z - 6.4, ngon(0, 0, 2.6, 10).map(([a, b]) => [x + 1 + a * 1.7, ey + b * 0.9]), Z - 2.4, { ...TEAL, w: 0.35 });
  };
  const gear = (gx, gy) => line([[gx, gy, 6.5], [gx, gy, 1.8]], '#304544', 1.1) + wheel(gx, gy + 0.6, 1.8, 1.8);
  const windows = Array.from({ length: 11 }, (_, i) => {
    const [cx, cy] = iso([x - 13 + i * 2.9, y + 4.7, Z + 1.7]).map(r);
    return `<ellipse cx="${cx}" cy="${cy}" rx="0.62" ry="0.85" fill="#0B3C63"/>`;
  }).join('');
  return [
    poly([[x - 28, y - 3, 0], [x + 28, y - 4, 0], [x + 31, y, 0], [x + 27, y + 5, 0], [x + 9, y + 5, 0], [x - 7, y + 32, 0], [x - 12, y + 32, 0], [x - 7, y + 5, 0], [x - 28, y + 3, 0]], '#39444A'),
    wing(-1), engine(-1),
    poly([[x - 24, y - 1.5, Z + 4], [x - 30.5, y - 12, Z + 5], [x - 33.5, y - 12, Z + 5], [x - 30, y - 1.5, Z + 4]], '#D6E1DE', '#3F5E5B', 0.4),
    gear(x + 22, y), gear(x - 3, y - 3.4), gear(x - 3, y + 3.4),
    skin.join(''),
    windows,
    poly([[x + 25.6, y + 3.9, Z + 1.6], [x + 28.2, y + 2.7, Z + 0.9], [x + 28.4, y + 0.4, Z + 2], [x + 26, y + 0.6, Z + 3.7]], '#2C7CA3', '#0B3C63', 0.35),
    poly([[x + 20, y + 4.4, Z - 1.6], [x + 22.2, y + 4.3, Z - 1.6], [x + 22.2, y + 4.3, Z + 2.8], [x + 20, y + 4.5, Z + 2.8]], 'none', '#6E817F', 0.4),
    poly([[x - 20, y, Z + 5], [x - 29, y, Z + 17], [x - 34, y, Z + 17], [x - 31, y, Z + 4]], '#14625D', '#012120', 0.45),
    poly([[x - 26.3, y + 0.1, Z + 13], [x - 29, y + 0.1, Z + 17], [x - 34, y + 0.1, Z + 17], [x - 33.1, y + 0.1, Z + 13]], '#F28C38', '#6E3416', 0.35),
    poly([[x - 24, y + 1.5, Z + 4], [x - 30.5, y + 12, Z + 5], [x - 33.5, y + 12, Z + 5], [x - 30, y + 1.5, Z + 4]], '#E7ECEB', '#3F5E5B', 0.4),
    engine(1), wing(1),
  ].join('');
};

/** Planilla acostada: cabecera teal, columnas y filas. */
const sheet = (x, y, w, d, z) => {
  const out = [box(x, y, z, w, d, 1.2, { ...PAPER, w: 0.4 }), flat(x + 1.5, y + 1.5, w - 3, 3.4, z + 1.2, '#14625D', '#073D3D', 0.3)];
  const rows = Math.floor((d - 7) / 2.8);
  for (let i = 0; i < rows; i += 1) {
    const yy = y + 6.6 + i * 2.8;
    out.push(line([[x + 1.5, yy + 1.9, z + 1.2], [x + w - 1.5, yy + 1.9, z + 1.2]], '#C2D0CD', 0.3));
    [[0.1, 0.16], [0.36, 0.13 + (i % 3) * 0.03], [0.64, 0.12]].forEach(([at, len], c) => {
      out.push(line([[x + w * at, yy + 0.7, z + 1.2], [x + w * (at + len), yy + 0.7, z + 1.2]], c === 2 && i === 2 ? '#F28C38' : '#647675', 0.75));
    });
  }
  out.push(line([[x + w * 0.31, y + 5, z + 1.2], [x + w * 0.31, y + d - 1.5, z + 1.2]], '#C2D0CD', 0.3), line([[x + w * 0.59, y + 5, z + 1.2], [x + w * 0.59, y + d - 1.5, z + 1.2]], '#C2D0CD', 0.3));
  return out.join('');
};

const paving = (x, y, w, d, step = 13) => {
  const out = [flat(x, y, w, d, 0, '#C7D3D0', '#7E9491', 0.4)];
  for (let i = step; i < w; i += step) out.push(line([[x + i, y, 0], [x + i, y + d, 0]], '#A9B8B5', 0.4));
  for (let i = step; i < d; i += step) out.push(line([[x, y + i, 0], [x + w, y + i, 0]], '#A9B8B5', 0.4));
  return out.join('');
};

/** Camioneta doble cabina o furgón, a lo largo de x con el frente hacia +x. */
const vehicle = (x, y, kind) => {
  const van = kind === 'van';
  const [w, d] = [38, 15];
  const c = { ...(van ? WALL : TEAL), w: 0.4 };
  const cab = (x0, x1, t0, t1, z0, z1) => loft([[x + x0, y], [x + x1, y], [x + x1, y + d], [x + x0, y + d]], z0, [[x + t0, y + 1], [x + t1, y + 1], [x + t1, y + d - 1], [x + t0, y + d - 1]], z1, c);
  const pane = (a, b, ta, tb, z0, z1) => poly([[x + a, y + d - 0.15, z0], [x + b, y + d - 0.15, z0], [x + tb, y + d - 0.8, z1], [x + ta, y + d - 0.8, z1]], '#7CC4E0', '#0B3C63', 0.4)
    + line([[x + a + 1, y + d - 0.5, z1 - 1.2], [x + a + 3.4, y + d - 0.5, z1 - 1.2]], '#DDF2FF', 0.5);
  const arches = [8, 30].map((a) => wheel(x + a, y + d + 0.3, 3.6, 4.5)).join('');
  return [
    shade(x + 2, y + 2, w + 3, d + 2, 0, '#94A4A3'),
    box(x, y, 3, w, d, 7.5, c),
    line([[x + 0.5, y + d, 6.2], [x + w - 0.5, y + d, 6.2]], van ? '#2A7F78' : '#F28C38', 1.3),
    van ? [
      cab(0, 33, 0.6, 27, 10.5, 21),
      pane(24.5, 31.4, 24.5, 26.4, 11.4, 19.4),
      faceL(x + 2, y + d, 20, 11.4, 6.4, '#E4ECEA', '#94A4A3', 0.35),
      line([[x + 13, y + d, 4], [x + 13, y + d, 18.6]], '#94A4A3', 0.45),
      line([[x + 14.2, y + d, 10], [x + 16.4, y + d, 10]], '#304544', 0.8),
      poly([[x + 33, y + 1.3, 10.9], [x + 33, y + d - 1.3, 10.9], [x + 27.4, y + d - 2, 20.3], [x + 27.4, y + 2, 20.3]], '#4FA3C7', '#0B3C63', 0.4),
      box(x + 7, y + 4, 21, 9, 7, 1.6, { ...METAL, w: 0.3 }),
    ].join('') : [
      flat(x + 1, y + 1.4, 13.5, d - 2.8, 10.55, '#2F3A40', '#12181B', 0.4),
      box(x + 2.4, y + 3, 10.5, 5, 5, 4.4, { ...WOOD, w: 0.35 }), box(x + 8, y + 7, 10.5, 4.6, 4.6, 3.2, { ...ORANGE, w: 0.35 }),
      cab(14.5, 31, 16, 26.6, 10.5, 18.8),
      pane(16.3, 22, 17.3, 21.6, 11.2, 17.6), pane(23.2, 29, 23, 25.6, 11.2, 17.6),
      poly([[x + 31, y + 1.3, 10.9], [x + 31, y + d - 1.3, 10.9], [x + 26.9, y + d - 2, 18.3], [x + 26.9, y + 2, 18.3]], '#4FA3C7', '#0B3C63', 0.4),
      line([[x + 22.6, y + d, 4], [x + 22.6, y + d, 10]], '#073D3D', 0.5),
      box(x + 19, y + 5, 18.8, 3, 5, 1.4, { ...ORANGE, w: 0.3 }),
    ].join(''),
    faceR(x + w, y + 1.6, 3, 6.4, 2.4, '#FFE27A', '#6B4A05', 0.35), faceR(x + w, y + d - 4.6, 3, 6.4, 2.4, '#FFE27A', '#6B4A05', 0.35),
    faceR(x + w, y + 5.4, 4.4, 6.3, 2.2, '#304544', '#12181B', 0.3),
    box(x + w, y, 3, 1.3, d, 2.2, { ...DARK, w: 0.3 }),
    arches,
  ].join('');
};

const cone = (x, y) => disc(x, y, 0, 1.9, '#B85A17', '#6E3416') + loft(ngon(x, y, 1.5), 0.3, ngon(x, y, 0.4), 6, { ...ORANGE, w: 0.3 })
  + line([[x - 0.6, y + 0.8, 3], [x + 0.9, y + 0.5, 3]], '#FFFFFF', 0.9);

const leafTree = (x, y, h, k = 1) => {
  const t = h * 0.42;
  const blobs = [[0, 0, t + h * 0.24, 0.27, '#35862A'], [-2.2, 1.8, t + h * 0.14, 0.23, '#4FAE3A'], [2.4, 0.4, t + h * 0.12, 0.21, '#2E7A24'], [-0.8, 0.2, t + h * 0.38, 0.22, '#5DBD54'], [-1.9, 0.4, t + h * 0.42, 0.11, '#98E375']];
  return (z0) => disc(x + 1, y + 1, z0, h * 0.2, '#35862A') + box(x - 0.9 * k, y - 0.9 * k, z0, 1.8 * k, 1.8 * k, t, { ...SOIL, w: 0.25 })
    + blobs.map(([dx, dy, z, q, c]) => ball(x + dx * k, y + dy * k, z0 + z, r(h * q), c, c === '#98E375' ? undefined : '#1D5E27')).join('');
};

const scenes = {
  manifiestos: {
    title: 'Avión en la pista y una planilla de vuelos',
    draw: () => [
      ground(), runway(-34, 24), pine(-44, -45, 15), airplane(4, -22),
      shade(-28, 16, 47, 33), sheet(-30, 14, 46, 32, 0),
      box(20, 30, 0, 2.2, 15, 1.4, { ...ORANGE, w: 0.35 }), loft(rect(20, 45, 2.2, 0.1), 0, rect(20.9, 48, 0.4, 0.1), 1.2, { ...WOOD, w: 0.3 }),
      pine(43, 22, 19), pine(36, 38, 15), tuft(28, 20), tuft(-42, 30), tuft(-40, 46), tuft(46, 44), tuft(30, 47),
    ].join(''),
  },
  ordenes: {
    title: 'Comprobante sobre el mesón de un banco',
    draw: () => [
      ground(), paving(-46, -46, 92, 92, 15.3),
      // Muro del fondo con ventanilla.
      box(-44, -44, 0, 88, 5, 40, WALL), box(-45.5, -45.5, 40, 91, 8, 3, TEAL),
      ...[-34, -8, 18].map((x) => faceL(x, -39, 18, 14, 19, '#7CC4E0', '#0B3C63', 0.45) + line([[x + 2.4, -39, 30.6], [x + 7.4, -39, 30.6]], '#DDF2FF', 0.8) + line([[x + 9, -39, 14], [x + 9, -39, 33]], '#FFFFFF', 0.8)),
      shade(-34, -10, 78, 30, 0, '#A9B8B5'),
      box(-36, -14, 0, 72, 27, 21, { ...WOOD, w: 0.45 }),
      ...[-34, -11, 12].map((x) => faceL(x, 13, 21, 3, 15, '#A87142', '#4A2C17', 0.4)),
      faceR(36, -11.5, 22, 3, 15, '#7A4B2E', '#4A2C17', 0.4),
      box(-38, -16, 21, 76, 31, 2.6, { ...CONCRETE, w: 0.45 }),
      // Comprobante con timbre.
      box(-24, -11, 23.6, 30, 22, 0.8, { ...PAPER, w: 0.4 }),
      flat(-22, -9, 11, 3, 24.4, '#14625D'),
      ...[0, 1, 2, 3].map((i) => line([[-22, -3 + i * 2.8, 24.4], [-7 - (i % 2) * 3, -3 + i * 2.8, 24.4]], '#647675', 0.8)),
      line([[-22, 8.6, 24.4], [-1, 8.6, 24.4]], '#F28C38', 1.2),
      disc(-0.5, 0, 24.4, 4.4, '#FFFFFF', '#35862A'), line([[-2.7, 0.4, 24.4], [-0.9, 1.9, 24.4], [1.7, -2.1, 24.4]], '#35862A', 1.5),
      // Timbre de mesón y monedas.
      disc(22, 7, 23.6, 4.6, '#304544', '#12181B'), disc(22, 7, 24.8, 3.9, '#E7ECEB', '#304544'), ball(22, 7, 26.6, 2.7, '#B9C5C3', '#304544'), ball(22, 7, 29.6, 0.9, '#F28C38', '#6E3416'),
      ...[0, 1, 2, 3, 4].map((i) => disc(27, -8, 24 + i * 1.3, 3.2, i === 4 ? '#FFE27A' : '#E0B23C', '#6B4A05')),
      ...[0, 1, 2].map((i) => disc(18, -9, 24 + i * 1.3, 3.2, i === 2 ? '#FFE27A' : '#E0B23C', '#6B4A05')),
      box(-41, 24, 0, 9, 9, 8, { ...CONCRETE, w: 0.4 }), leafTree(-36.5, 28.5, 24)(8),
    ].join(''),
  },
  documentos: {
    title: 'Archivador con una carpeta que sobresale',
    draw: () => {
      const [x, y, w, d] = [-26, -24, 34, 34];
      const drawer = (z) => faceL(x + 2, y + d, w - 4, z, 15, '#F4F8F6', '#3F5E5B', 0.5)
        + faceL(x + 12, y + d, 10, z + 9, 3.6, '#FFFFFF', '#3F5E5B', 0.35) + line([[x + 13.6, y + d, z + 10.8], [x + 19.5, y + d, z + 10.8]], '#647675', 0.6)
        + box(x + 11, y + d, z + 4.4, 12, 1.4, 1.6, { ...METAL, w: 0.35 });
      const open = 20;
      const folders = [['#F28C38', '#6E3416', 3], ['#FFFFFF', '#3F5E5B', 1.5], ['#7CC4E0', '#0B3C63', 2.2], ['#FFFFFF', '#3F5E5B', 1.4]].map(([c, e, up], i) => {
        const fy = y + d + 3 + i * 4;
        return faceL(x + 4.5, fy, w - 9, 46, 11 + up, c, e, 0.4) + faceL(x + 6 + i * 5.2, fy, 7, 57 + up, 2.2, c, e, 0.4);
      }).join('');
      return [
        ground(), paving(-46, -46, 92, 92, 15.3),
        shade(x + 4, y + 5, w + 7, d + open + 3, 0, '#A9B8B5'),
        box(x, y, 0, w, d, 62, { ...WALL, w: 0.5 }), faceR(x + w, y + 3, d - 6, 4, 54, 'none', '#94A4A3', 0.45),
        drawer(5), drawer(23),
        faceL(x + 2, y + d, w - 4, 42, 15, '#39444A', '#12181B', 0.5),
        // Cajón abierto: fondo, carpetas y frente.
        box(x + 3, y + d, 42, w - 6, open, 1.4, { ...METAL, w: 0.35 }),
        folders,
        // La carpeta que falta guardar.
        faceL(x + 7, y + d + 17.4, w - 12, 48, 21, '#FFB366', '#6E3416', 0.5), faceL(x + 9, y + d + 17.4, 9, 69, 2.6, '#FFB366', '#6E3416', 0.5),
        line([[x + 11, y + d + 17.5, 64], [x + 22, y + d + 17.5, 64]], '#6E3416', 0.8), line([[x + 11, y + d + 17.5, 61], [x + 18, y + d + 17.5, 61]], '#6E3416', 0.8),
        faceR(x + w - 3, y + d, open, 42, 10, '#B5C6C2', '#3F5E5B', 0.45),
        box(x + 2, y + d + open, 41, w - 4, 2, 15, { ...WALL, w: 0.5 }),
        faceL(x + 12, y + d + open + 2, 10, 50, 3.6, '#FFFFFF', '#3F5E5B', 0.35), line([[x + 13.6, y + d + open + 2, 51.8], [x + 19.5, y + d + open + 2, 51.8]], '#647675', 0.6),
        box(x + 11, y + d + open + 2, 45.4, 12, 1.4, 1.6, { ...METAL, w: 0.35 }),
        // Cajas de archivo al lado.
        shade(22, -16, 24, 24, 0, '#A9B8B5'),
        box(18, -20, 0, 24, 22, 14, { ...WOOD, w: 0.45 }), box(17, -21, 14, 26, 24, 3, { ...WOOD, w: 0.45 }),
        faceL(25, 2, 10, 5, 4, '#FFFFFF', '#4A2C17', 0.35), line([[27, 2, 7], [33, 2, 7]], '#647675', 0.6),
        box(20, -18, 17, 20, 18, 11, { ...WOOD, w: 0.45 }), box(19, -19, 28, 22, 20, 2.6, { ...WOOD, w: 0.45 }),
        faceL(25, 0, 10, 21, 4, '#FFFFFF', '#4A2C17', 0.35), line([[27, 0, 23], [32, 0, 23]], '#647675', 0.6),
        box(28, 24, 0, 11, 11, 9, { ...TEAL, w: 0.4 }), leafTree(33.5, 29.5, 26)(9),
      ].join('');
    },
  },
  equipo: {
    title: 'Camioneta y furgón en un patio de faena',
    draw: () => [
      ground(), flat(-H, -28, 2 * H, 76, 0, '#C9B694', '#8A7350', 0.4),
      ...[[-40, -18], [-8, 2], [22, -14], [40, 30], [-30, 42], [10, 44], [46, 6], [-46, 12]].map(([x, y]) => disc(x, y, 0, 1.1, '#B39E78')),
      line([[-50, 40, 0], [50, 40, 0]], '#B39E78', 1.4), line([[-50, 45, 0], [50, 45, 0]], '#B39E78', 1.4),
      // Oficina en contenedor y estanque.
      box(-44, -47, 0, 48, 17, 20, { ...ORANGE, w: 0.45 }),
      ...Array.from({ length: 13 }, (_, i) => line([[-41 + i * 3.6, -30, 1.4], [-41 + i * 3.6, -30, 18.6]], '#DB7423', 0.5)),
      faceL(-38, -30, 9, 0.8, 15, '#14625D', '#012120', 0.45), ball(-30.6, -30, 7.6, 0.6, '#FFE27A'),
      faceL(-24, -30, 11, 7, 8, '#7CC4E0', '#0B3C63', 0.45), line([[-22.6, -30, 13.4], [-18, -30, 13.4]], '#DDF2FF', 0.6), faceL(-9, -30, 9, 7, 8, '#7CC4E0', '#0B3C63', 0.45),
      box(-45, -48, 20, 50, 19, 1.6, { ...METAL, w: 0.4 }),
      pine(18, -44, 17), pine(28, -46, 22),
      ...[34, 41, 48].map((x) => line([[x, -32, 0], [x, -32, 9]], '#4A2C17', 1.1)), line([[34, -32, 7], [50, -32, 7]], '#8C5A33', 1.1), line([[34, -32, 4], [50, -32, 4]], '#8C5A33', 1.1),
      vehicle(-38, -18, 'van'), vehicle(-10, 14, 'pickup'),
      cone(38, 16), cone(38, 29), cone(-24, 34),
      box(-45, 20, 0, 13, 10, 7, { ...WOOD, w: 0.4 }), box(-43, 21, 7, 8, 7, 5, { ...CONCRETE, w: 0.4 }),
    ].join(''),
  },
  ranking: {
    title: 'Tres terrazas con árboles de distinta altura',
    draw: () => {
      const terrace = (x, y, w, d, h) => [
        box(x, y, 0, w, d, h, { ...CONCRETE, w: 0.45 }),
        ...Array.from({ length: Math.floor(h / 7) }, (_, i) => line([[x, y + d, (i + 1) * 7], [x + w, y + d, (i + 1) * 7], [x + w, y, (i + 1) * 7]], '#7E9491', 0.5)),
        ...Array.from({ length: Math.ceil(h / 7) }, (_, i) => [0.3, 0.72].map((k) => {
          const u = k - (i % 2) * 0.16;
          const top = Math.min(h, (i + 1) * 7);
          return line([[x + w * u, y + d, i * 7], [x + w * u, y + d, top]], '#7E9491', 0.5) + line([[x + w, y + d * u, i * 7], [x + w, y + d * u, top]], '#5F7370', 0.5);
        }).join('')),
        box(x - 0.8, y - 0.8, h, w + 1.6, d + 1.6, 2.4, { ...GRASS, w: 0.4 }),
      ].join('');
      return [
        ground(), pine(-46, -46, 13),
        shade(-10, -36, 36, 36), terrace(-16, -40, 32, 32, 34), leafTree(-1, -25, 52, 1.7)(36.4),
        shade(-40, -2, 36, 34), terrace(-46, -6, 32, 32, 20), leafTree(-31, 9, 36, 1.3)(22.4),
        shade(20, 2, 32, 34), terrace(14, -2, 31, 31, 9), leafTree(29, 13, 23, 1)(11.4),
        tuft(-44, 38), tuft(-26, 45), tuft(24, 42), tuft(44, 46), tuft(44, -28), tuft(34, -40),
      ].join('');
    },
  },
  'resumen-vacio': {
    title: 'Torre de control junto a una pista sin aviones',
    draw: () => [
      ground(), runway(18, 20), pine(-43, -44, 24), pine(-26, -46, 18), pine(-45, -26, 17),
      tower(-20, -18), terminal(-8, -25), pine(38, -43, 21), pine(45, -30, 15),
      box(32, 0, 0, 7, 4, 3.6, ORANGE), box(33, 0.6, 3.6, 3, 2.8, 2.4, GLASS),
      disc(33.8, 4, 1, 0.9, '#2F3A40'), disc(37.6, 4, 1, 0.9, '#2F3A40'),
      tuft(-38, 6), tuft(12, 6), tuft(46, 8), tuft(-30, 46), tuft(8, 47), windsock(30, 45),
    ].join(''),
  },
};

mkdirSync(OUT, { recursive: true });
for (const [name, { title, draw }] of Object.entries(scenes)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="14 -8 232 200" width="464" height="400"><title>${title}</title>${draw()}</svg>\n`;
  writeFileSync(join(OUT, `${name}.svg`), svg);
  console.log(name, `${Math.round(svg.length / 102.4) / 10} KB`);
}
