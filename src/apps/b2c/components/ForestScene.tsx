import React, { useEffect, useState } from 'react';
import b2cApi from '../services/b2cApi';
import { TREES, type TreeKind } from '../../../shared/components/nature/trees';
import { fmtInt } from '../ui';
import './ForestScene.css';

/** Dónde brota cada árbol, en orden. Los altos van a la derecha, donde no hay textos del menú. */
const PLOTS: { x: number; y: number; s: number; kind: TreeKind; back?: boolean }[] = [
  { x: 190, y: 121, s: 1.7, kind: 'araucaria' },
  { x: 158, y: 122, s: 1.15, kind: 'cipres' },
  { x: 222, y: 122, s: 1.3, kind: 'coihue' },
  { x: 126, y: 121, s: 0.9, kind: 'coihue' },
  { x: 92, y: 119, s: 0.85, kind: 'araucaria' },
  { x: 206, y: 108, s: 0.95, kind: 'cipres', back: true },
  { x: 60, y: 118, s: 0.8, kind: 'cipres' },
  { x: 174, y: 109, s: 0.8, kind: 'coihue', back: true },
  { x: 30, y: 118, s: 0.85, kind: 'araucaria' },
  { x: 236, y: 108, s: 1, kind: 'araucaria', back: true },
  { x: 142, y: 110, s: 0.7, kind: 'araucaria', back: true },
  { x: 76, y: 118, s: 0.65, kind: 'coihue' },
  { x: 110, y: 109, s: 0.6, kind: 'cipres', back: true },
  { x: 10, y: 118, s: 0.75, kind: 'cipres' },
  { x: 46, y: 107, s: 0.55, kind: 'araucaria', back: true },
  { x: 208, y: 123, s: 0.9, kind: 'cipres' },
  { x: 20, y: 106, s: 0.5, kind: 'coihue', back: true },
  { x: 172, y: 123, s: 0.75, kind: 'coihue' },
];

const FRESH_MS = 60_000;
/** Lo último que se supo y cuántos árboles ya brotaron: cada página vuelve a montar el menú. */
let known: { userKey: string; trees: number; at: number } | null = null;
let sprouted = { userKey: '', count: 0 };

/** Árboles que captan en un año lo que la persona compensó; null mientras no se sabe. */
function useForest(userKey: string) {
  const current = known?.userKey === userKey ? known : null;
  const [trees, setTrees] = useState<number | null>(current?.trees ?? null);

  useEffect(() => {
    if (!userKey || (known?.userKey === userKey && Date.now() - known.at < FRESH_MS)) return;
    let active = true;
    b2cApi.getDashboardStats('all')
      .then((d) => {
        known = { userKey, trees: d.planetEquivalent.treesCount, at: Date.now() };
        if (active) setTrees(known.trees);
      })
      .catch(() => { /* Sin el dato queda el paisaje, sin árboles ni cifra. */ });
    return () => { active = false; };
  }, [userKey]);

  return trees;
}

/** El bosque de la persona al pie del menú: un árbol por cada uno de los que equivale su compensación. */
const ForestScene: React.FC<{ collapsed: boolean; userKey: string }> = ({ collapsed, userKey }) => {
  const trees = useForest(userKey);
  const count = Math.min(trees ?? 0, PLOTS.length);
  const [before] = useState(() => (sprouted.userKey === userKey ? sprouted.count : 0));
  useEffect(() => {
    if (trees !== null) sprouted = { userKey, count };
  }, [userKey, trees, count]);

  const planted = PLOTS.slice(0, count).map((plot, i) => ({ ...plot, i }));
  const draw = (back: boolean) => planted.filter((p) => Boolean(p.back) === back).map((p) => (
    <g key={p.i} transform={`translate(${p.x} ${p.y}) scale(${p.s})`}>
      <path
        d={TREES[p.kind]}
        className={p.i < before ? 'bosque-mece' : 'bosque-brota'}
        style={{ '--i': p.i - before, '--x': p.x } as React.CSSProperties}
      />
    </g>
  ));

  return (
    <div className="bosque" data-collapsed={collapsed || undefined}>
      <svg viewBox="0 0 240 130" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
        <circle className="bosque-sol" cx="160" cy="72" r="13" />
        <path className="bosque-cordillera" d="M0 101L22 90L40 96L66 77L84 88L104 80L128 92L150 70L166 80L190 54L206 70L218 63L240 82V130H0Z" />
        <path className="bosque-nieve" d="M190 54L199 63.500L193.500 61.500L189.500 66L186 62L180 63.200ZM66 77L73 81L68 81L64.500 83.500L61 81.200ZM150 70L157 75L151.500 74L148 77L144.500 75.500ZM218 63L225 69L219 67.500L215.500 70L213.800 66Z" />
        <path className="bosque-loma" d="M0 108Q40 97 92 106T186 104T240 101V130H0Z" />
        <g className="bosque-atras">{draw(true)}</g>
        <path className="bosque-suelo" d="M0 117Q54 113 112 119T240 119V130H0Z" />
        <g className="bosque-frente">{draw(false)}</g>
      </svg>
      {!collapsed && trees !== null && (
        <p>
          {trees > 0 ? (
            <><strong>{fmtInt(trees)} {trees === 1 ? 'árbol' : 'árboles'}</strong> captarían en un año lo que compensaste</>
          ) : 'Aquí crece tu bosque cuando compensas'}
        </p>
      )}
    </div>
  );
};

export default ForestScene;
