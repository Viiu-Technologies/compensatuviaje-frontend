import React, { useEffect, useState } from 'react';
import { getPartnerStats } from '../services/partnerApi';
import { fmtPercent } from '../../b2c/ui';
import { MARCAS } from './marcas';
import './Surcos.css';

const SURCOS = 10;
const HORIZONTE = 70;
const FRENTE = 166;
const FRESH_MS = 60_000;
/** Lo último que se supo de cada partner: el menú se monta dos veces, fijo y en celular. */
let known: { userKey: string; share: number | null; at: number } | null = null;

/** Surcos plantados: el décimo solo con toda la capacidad vendida. */
export const plantedRows = (share: number | null): number =>
  share === null || share <= 0 ? 0 : Math.max(1, Math.floor((Math.min(share, 100) / 100) * SURCOS));

/** Porcentaje vendido de los proyectos activos; null mientras no se sabe o si no hay capacidad. */
function useShare(userKey: string, section: string) {
  const [share, setShare] = useState<number | null>(known?.userKey === userKey ? known.share : null);

  useEffect(() => {
    if (!userKey || (known?.userKey === userKey && Date.now() - known.at < FRESH_MS)) return;
    let active = true;
    getPartnerStats()
      .then((stats) => {
        const total = Number(stats?.compensations.total_capacity_total ?? 0);
        const sold = Number(stats?.compensations.total_capacity_sold ?? 0);
        const value = total > 0 ? Math.min(100, (sold / total) * 100) : null;
        known = { userKey, share: value, at: Date.now() };
        if (active) setShare(value);
      })
      .catch(() => { /* Sin el dato queda la tierra sin plantar, sin cifra. */ });
    return () => { active = false; };
  }, [userKey, section]);

  return share;
}

/** Del frente (0) al horizonte (9), cada surco más chico y más junto. */
const ROWS = Array.from({ length: SURCOS }, (_, i) => {
  const size = 0.8 ** i;
  const y = FRENTE - ((FRENTE - HORIZONTE) * (1 - 0.78 ** i)) / (1 - 0.78 ** SURCOS);
  const gap = 27 * size;
  const first = 120 - gap * Math.ceil(135 / gap) + (i % 2) * (gap / 2);
  return { i, size, y, xs: Array.from({ length: Math.ceil((255 - first) / gap) }, (_, n) => first + n * gap) };
}).reverse();

/** Tierra al pie del menú: sus diez surcos se plantan con la capacidad vendida. */
const Surcos: React.FC<{ collapsed: boolean; userKey: string; section: string }> = ({ collapsed, userKey, section }) => {
  const share = useShare(userKey, section);
  const planted = plantedRows(share);

  return (
    <div className="surcos">
      <svg viewBox="0 0 240 176" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <path className="surcos-loma" d="M0 70Q40 54 86 64T170 58T240 66V176H0Z" />
        {ROWS.map(({ i, size, y, xs }) => (
          <g key={i} data-on={i < planted || undefined} style={{ '--i': i } as React.CSSProperties}>
            <path className="surcos-tierra" d={`M0 ${y - 3.2 * size}H240V${y + 9 * size}H0Z`} />
            {xs.map((x) => (i < planted ? (
              <path key={x} className="surcos-planta" transform={`translate(${x} ${y + 1.8 * size}) scale(${1.9 * size})`} d={MARCAS.arbol} />
            ) : (
              <ellipse key={x} className="surcos-hoyo" cx={x} cy={y + 1.8 * size} rx={3.6 * size} ry={1.3 * size} />
            )))}
          </g>
        ))}
      </svg>
      {!collapsed && share !== null && (
        <p><strong>{fmtPercent(share)} vendido</strong> de la capacidad de tus proyectos activos.</p>
      )}
    </div>
  );
};

export default Surcos;
