/**
 * Curvas de nivel de un terreno hecho de cerros: [x, y, altura, radio x, radio y].
 * `sharp` 1 da lomas redondas; cerca de 0.5, cumbres en punta.
 */
const r = (n) => Math.round(n * 10) / 10;

export const terrain = (hills, sharp = 1) => (x, y) => {
  let z = 0;
  for (const [cx, cy, h, rx, ry = rx] of hills) z += h * Math.exp(-((((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2) ** sharp));
  // Ondulación suave para que las curvas no queden elípticas.
  return z * (1 + 0.1 * Math.sin(x * 0.09 + y * 0.05) + 0.07 * Math.sin(x * 0.05 - y * 0.13 + 2));
};

/** Anillos cerrados donde el terreno vale `level`, dentro de [x0, y0, x1, y1]. */
export const rings = (z, level, [x0, y0, x1, y1], step = 4) => {
  const nx = Math.ceil((x1 - x0) / step) + 1;
  const ny = Math.ceil((y1 - y0) / step) + 1;
  // El borde vale menos que cualquier nivel: así todo anillo se cierra.
  const at = (i, j) => (i <= 0 || j <= 0 || i >= nx - 1 || j >= ny - 1 ? -1 : z(x0 + i * step, y0 + j * step) - level);
  const next = new Map();
  const cross = (i, j, k, l) => {
    const [a, b] = [at(i, j), at(k, l)];
    const t = a / (a - b);
    const key = i + j < k + l ? `${i},${j},${k},${l}` : `${k},${l},${i},${j}`;
    return { key, p: [x0 + (i + (k - i) * t) * step, y0 + (j + (l - j) * t) * step] };
  };
  for (let j = 0; j < ny - 1; j += 1) {
    for (let i = 0; i < nx - 1; i += 1) {
      const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
      const inside = c.map(([a, b]) => at(a, b) > 0);
      const into = [];
      const out = [];
      for (let e = 0; e < 4; e += 1) {
        const f = (e + 1) % 4;
        if (inside[e] === inside[f]) continue;
        (inside[e] ? out : into).push(cross(...c[e], ...c[f]));
      }
      out.forEach((a, n) => next.set(a.key, { p: a.p, to: into[n].key }));
    }
  }
  const list = [];
  while (next.size) {
    const ring = [];
    let [key] = next.keys();
    while (next.has(key)) {
      const { p, to } = next.get(key);
      next.delete(key);
      ring.push(p);
      key = to;
    }
    if (ring.length > 5) list.push(ring);
  }
  return list;
};

/** Trazo suave y cerrado que pasa por los puntos medios. */
export const ringPath = (ring, map = (p) => p) => {
  const p = ring.filter((_, i) => i % 2 === 0).map(map);
  const mid = (a, b) => [r((a[0] + b[0]) / 2), r((a[1] + b[1]) / 2)];
  const [sx, sy] = mid(p[p.length - 1], p[0]);
  return `M${sx} ${sy}${p.map((q, i) => `Q${r(q[0])} ${r(q[1])} ${mid(q, p[(i + 1) % p.length]).join(' ')}`).join('')}Z`;
};
