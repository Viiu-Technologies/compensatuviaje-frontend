import React, { useEffect, useState } from 'react';
import { getEmissionDebt } from '../services/ordersService';
import { fmtPercent } from '../ui';
import { CURVAS } from './cordillera.generated';
import './Cordillera.css';

const FRESH_MS = 60_000;
/** Lo último que se supo de cada empresa: el menú se monta dos veces, fijo y en celular. */
let known: { userKey: string; share: number | null; at: number } | null = null;

/** Curvas ganadas: la cumbre solo se pinta con toda la huella compensada. */
export const filledCurves = (share: number | null): number =>
  share === null || share <= 0 ? 0 : Math.max(1, Math.floor((Math.min(share, 100) / 100) * CURVAS.length));

/** Porcentaje compensado; null mientras no se sabe o si la empresa aún no tiene huella. */
function useShare(userKey: string, section: string) {
  const [share, setShare] = useState<number | null>(known?.userKey === userKey ? known.share : null);

  useEffect(() => {
    if (!userKey || (known?.userKey === userKey && Date.now() - known.at < FRESH_MS)) return;
    let active = true;
    getEmissionDebt()
      .then(({ totalEmitted, totalCompensated }) => {
        const value = totalEmitted > 0 ? Math.min(100, (totalCompensated / totalEmitted) * 100) : null;
        known = { userKey, share: value, at: Date.now() };
        if (active) setShare(value);
      })
      .catch(() => { /* Sin el dato queda el relieve, sin verde ni cifra. */ });
    return () => { active = false; };
  }, [userKey, section]);

  return share;
}

/** Cordillera al pie del menú: sus curvas de nivel se llenan de verde con lo compensado. */
const Cordillera: React.FC<{ collapsed: boolean; userKey: string; section: string }> = ({ collapsed, userKey, section }) => {
  const share = useShare(userKey, section);
  const filled = filledCurves(share);

  return (
    <div className="cordillera" data-collapsed={collapsed || undefined}>
      <svg viewBox="0 0 240 160" preserveAspectRatio="none" aria-hidden="true">
        {CURVAS.map((d, i) => (
          <path key={i} d={d} data-on={i < filled || undefined} style={{ '--i': i } as React.CSSProperties} />
        ))}
      </svg>
      {!collapsed && share !== null && (
        <p><strong>{fmtPercent(share)} compensado.</strong> La cumbre es toda tu huella.</p>
      )}
    </div>
  );
};

export default Cordillera;
