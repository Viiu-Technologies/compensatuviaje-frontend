import React from 'react';
import { fmtInt } from '../../b2c/ui';
import { unitInfo, type ProjectInCycle, type UnitInfo } from '../ciclo';
import { MARCAS } from './marcas';
import './campo.css';

const MAX = 100;
const ANCHO = 50;
const ALTO = 36;
const SESGO = 24;
const TOPE = 34;
/** Altura de cada marca sobre su surco, como fracción de la fila. */
const SURCO = 0.78;

export interface ParcelaData {
  capacity: number;
  sold: number;
  /** null: no se pudo consultar la evidencia. */
  verified: number | null;
  soldThisMonth: number;
  leftThisMonth: number;
  unit: UnitInfo;
}

export const plotData = ({ project, cycle }: Pick<ProjectInCycle, 'project' | 'cycle'>): ParcelaData => ({
  capacity: project.capacity_total ?? 0,
  sold: project.capacity_sold ?? 0,
  verified: cycle.verified,
  soldThisMonth: cycle.soldThisMonth,
  leftThisMonth: project.monthly_stock_remaining ?? 0,
  unit: unitInfo(project),
});

/** Reparte la capacidad en un máximo de 100 dibujos. Lo que existe ocupa al menos uno. */
export const plotOf = ({ capacity, sold, verified, soldThisMonth, leftThisMonth }: Omit<ParcelaData, 'unit'>) => {
  const scale = Math.max(1, Math.ceil(capacity / MAX));
  const cells = Math.ceil(capacity / scale);
  const count = (n: number) => (n <= 0 ? 0 : Math.min(cells, Math.max(1, Math.round(n / scale))));
  const soldCells = count(Math.min(sold, capacity));
  const greenCells = Math.min(soldCells, count(verified ?? 0));
  return {
    scale,
    cells,
    soldCells,
    // Nada se pinta como verificado del todo si aún falta por verificar.
    greenCells: verified !== null && verified < sold && greenCells === soldCells ? Math.max(0, soldCells - 1) : greenCells,
    monthFrom: Math.max(0, soldCells - count(soldThisMonth)),
    monthTo: Math.min(cells, soldCells + count(leftThisMonth)),
  };
};

const Plano: React.FC<{ data: ParcelaData; rows: number; fence: boolean; className?: string }> = ({ data, rows, fence, className }) => {
  const plot = plotOf(data);
  const cols = Math.ceil(plot.cells / rows);
  const x = (c: number, r: number) => 8 + c * ANCHO + (rows - r) * SESGO;
  const y = (r: number) => TOPE + r * ALTO;
  /** Se planta por columnas, desde la esquina más cercana. */
  const index = (c: number, r: number) => c * rows + (rows - 1 - r);
  const inMonth = (c: number, r: number) =>
    c >= 0 && c < cols && r >= 0 && r < rows && index(c, r) >= plot.monthFrom && index(c, r) < plot.monthTo;

  const cords: string[] = [];
  const stakes = new Map<string, { c: number; r: number; flat: boolean; steep: boolean }>();
  const cord = (c1: number, r1: number, c2: number, r2: number) => {
    cords.push(`M${x(c1, r1)} ${y(r1) - 12}L${x(c2, r2)} ${y(r2) - 12}`);
    for (const [c, r] of [[c1, r1], [c2, r2]]) {
      const s = stakes.get(`${c},${r}`) ?? { c, r, flat: false, steep: false };
      if (r1 === r2) s.flat = true; else s.steep = true;
      stakes.set(`${c},${r}`, s);
    }
  };
  const rowsList = Array.from({ length: rows }, (_, r) => r);
  const colsList = Array.from({ length: cols }, (_, c) => c);
  if (fence) {
    for (const r of rowsList) {
      for (const c of colsList) {
        if (!inMonth(c, r)) continue;
        if (!inMonth(c, r - 1)) cord(c, r, c + 1, r);
        if (!inMonth(c, r + 1)) cord(c, r + 1, c + 1, r + 1);
        if (!inMonth(c - 1, r)) cord(c, r, c, r + 1);
        if (!inMonth(c + 1, r)) cord(c + 1, r, c + 1, r + 1);
      }
    }
  }

  return (
    <svg viewBox={`0 0 ${cols * ANCHO + rows * SESGO + 20} ${rows * ALTO + TOPE + 20}`} className={className} aria-hidden="true">
      <path className="parcela-suelo" d={`M${x(0, 0)} ${y(0)}H${x(cols, 0)}L${x(cols, rows)} ${y(rows)}H${x(0, rows)}Z`} />
      <path className="parcela-corte" d={`M${x(0, rows)} ${y(rows)}H${x(cols, rows)}v14H${x(0, rows)}Z`} />
      <path className="parcela-canto" d={`M${x(cols, rows)} ${y(rows)}L${x(cols, 0)} ${y(0)}v14L${x(cols, rows)} ${y(rows) + 14}Z`} />
      <path className="parcela-surco" d={rowsList.map((r) => `M${x(0, r + SURCO)} ${y(r + SURCO)}H${x(cols, r + SURCO)}`).join('')} />
      {rowsList.flatMap((r) => colsList.map((c) => {
        const i = index(c, r);
        if (i >= plot.cells) return null;
        const at = { cx: x(c + 0.5, r + SURCO), cy: y(r + SURCO) };
        if (i >= plot.soldCells) return <ellipse key={i} className="parcela-hoyo" {...at} rx="7" ry="2.8" />;
        const state = data.verified === null ? 'vendido' : i < plot.greenCells ? 'verificado' : 'pendiente';
        return (
          <g key={i} transform={`translate(${at.cx} ${at.cy}) scale(2.15)`}>
            <path className="parcela-marca" data-estado={state} d={MARCAS[data.unit.mark]} style={{ '--c': c } as React.CSSProperties} />
          </g>
        );
      }))}
      {cords.length > 0 && <path className="parcela-cuerda" d={cords.join('')} />}
      {[...stakes.values()].filter((s) => s.flat && s.steep).sort((a, b) => a.r - b.r).map(({ c, r }) => (
        <path key={`${c},${r}`} className="parcela-estaca" d={`M${x(c, r) - 3.5} ${y(r) - 20}h7v18l-3.5 6l-3.5 -6Z`} />
      ))}
    </svg>
  );
};

const Clave: React.FC<{ unit: UnitInfo; state: string }> = ({ unit, state }) => (
  <svg viewBox="-9 -19 18 21" className="parcela-clave" aria-hidden="true">
    <path className="parcela-marca" data-estado={state} d={MARCAS[unit.mark]} />
  </svg>
);

/** Parcela de un proyecto: la capacidad completa, lo vendido, lo verificado y el cupo del mes entre estacas. */
const Parcela: React.FC<{ data: ParcelaData; mini?: boolean }> = ({ data, mini = false }) => {
  if (data.capacity <= 0) return null;
  const { unit, capacity, sold, verified, soldThisMonth, leftThisMonth } = data;
  if (mini) return <Plano data={data} rows={5} fence={false} className="parcela parcela-mini" />;
  const { scale } = plotOf(data);
  const quota = soldThisMonth + leftThisMonth;
  return (
    <div>
      <Plano data={data} rows={5} fence className="parcela parcela-ancha" />
      <Plano data={data} rows={10} fence className="parcela parcela-alta" />
      <ul className="parcela-leyenda">
        {verified === null ? (
          <li><Clave unit={unit} state="vendido" /><b>{fmtInt(sold)}</b> vendidos</li>
        ) : (
          <>
            {verified > 0 && <li><Clave unit={unit} state="verificado" /><b>{fmtInt(Math.min(verified, sold))}</b> verificados</li>}
            {sold > verified && <li><Clave unit={unit} state="pendiente" /><b>{fmtInt(sold - verified)}</b> vendidos por verificar</li>}
          </>
        )}
        <li><b>{fmtInt(Math.max(0, capacity - sold))}</b> {unit.many} libres de {fmtInt(capacity)}</li>
        {quota > 0 && (
          <li>
            <svg viewBox="0 0 16 20" className="parcela-clave" aria-hidden="true"><path className="parcela-estaca" d="M1 1h4v14l-2 4l-2 -4ZM11 1h4v14l-2 4l-2 -4ZM5 4h6v1.6h-6Z" /></svg>
            Entre estacas, el cupo del mes: quedan <b>{fmtInt(leftThisMonth)}</b> de {fmtInt(quota)}
          </li>
        )}
      </ul>
      <p className="parcela-escala">Cada dibujo {scale === 1 ? 'es' : 'son'} {fmtInt(scale)} {scale === 1 ? unit.one : unit.many}.</p>
    </div>
  );
};

export default Parcela;
