/**
 * Cordillera del menú de empresas: un perfil con diez curvas de nivel a la misma distancia.
 * Uso: node scripts/cordillera.mjs
 */
import { writeFileSync } from 'node:fs';

const LEVELS = 10;
const BASE = 148;
const BOTTOM = 160;
/** Perfil: [x, altura]. La cumbre va a la derecha, donde el menú no tiene textos. */
const RIDGE = [
  [-6, 42], [10, 55], [17, 50], [32, 72], [39, 66], [45, 69], [60, 47], [68, 52], [88, 86], [94, 79], [101, 83], [116, 60],
  [124, 66], [133, 61], [150, 97], [156, 94], [176, 138], [183, 127], [189, 130], [203, 101], [209, 105], [222, 82], [231, 88], [246, 70],
];
const TOP = Math.max(...RIDGE.map(([, h]) => h));
const r = (n) => Math.round(n * 10) / 10;

const height = (x) => {
  const i = Math.max(1, RIDGE.findIndex(([a]) => a >= x));
  const [[a, h], [b, k]] = [RIDGE[i - 1], RIDGE[i]];
  return h + ((k - h) * (x - a)) / (b - a);
};

/** Tramos del perfil que superan un nivel, con sus cortes exactos en la ladera. */
const runs = (level) => {
  const list = [];
  let run = null;
  RIDGE.forEach(([x, h], i) => {
    const prev = RIDGE[i - 1];
    if (prev && (prev[1] > level) !== (h > level)) {
      const cut = prev[0] + ((level - prev[1]) * (x - prev[0])) / (h - prev[1]);
      if (run) { list.push([...run, [cut, level]]); run = null; } else run = [[cut, level]];
    }
    if (h > level) (run ??= []).push([x, h]);
  });
  if (run) list.push(run);
  return list;
};

const paths = Array.from({ length: LEVELS }, (_, i) => {
  const level = (i / LEVELS) * TOP;
  return runs(level).map((run) => {
    const [x0, x1] = [run[0][0], run[run.length - 1][0]];
    const crest = run.map(([x, h]) => `${r(x)} ${r(BASE - h)}`).join('L');
    if (i === 0) return `M${crest}L${x1} ${BOTTOM}H${x0}Z`;
    // Vista de frente, la curva baja donde el cerro sobresale hacia quien mira.
    const n = Math.max(3, Math.round((x1 - x0) / 7));
    const foot = Array.from({ length: n + 1 }, (_, k) => {
      const x = x1 + ((x0 - x1) * k) / n;
      return [x, BASE - level + 0.85 * Math.max(0, height(x) - level) ** 0.55];
    });
    const curve = foot.slice(1, -1).map((p, k, all) => {
      const q = all[k + 1] ?? foot[n];
      const end = k === all.length - 1 ? q : [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      return `Q${r(p[0])} ${r(p[1])} ${r(end[0])} ${r(end[1])}`;
    }).join('');
    return `M${crest}L${r(foot[0][0])} ${r(foot[0][1])}${curve}Z`;
  }).join('');
});
writeFileSync(
  new URL('../src/apps/b2b/components/cordillera.generated.ts', import.meta.url),
  `// Generado con scripts/cordillera.mjs; no se edita a mano. De la curva más baja a la cumbre.\nexport const CURVAS = [\n${paths.map((d) => `  '${d}',`).join('\n')}\n];\n`,
);
