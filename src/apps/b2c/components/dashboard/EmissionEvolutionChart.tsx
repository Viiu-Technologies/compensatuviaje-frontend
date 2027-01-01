import React from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { MonthlyEvolutionItem } from '../../services/b2cApi';
import { Card, CardHeader, fmtNum } from '../../ui';

const SERIES = [
  { key: 'emissions', name: 'Emitido', color: '#073d3d' },
  { key: 'compensated', name: 'Compensado', color: '#079705' },
] as const;

const ChartTooltip: React.FC<{ active?: boolean; payload?: any[]; label?: string }> = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
      <p className="m-0 font-semibold text-gray-900">
        {label} {payload[0]?.payload?.year ?? ''}
      </p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="m-0 text-gray-700 tabular-nums">
          {entry.name}: {fmtNum(entry.value, 2)} tCO₂e
        </p>
      ))}
    </div>
  );
};

export const EmissionEvolutionChart: React.FC<{ data: MonthlyEvolutionItem[] }> = ({ data }) => {
  const isEmpty = data.every((m) => !m.emissions && !m.compensated);

  return (
    <Card className="h-full p-5 sm:p-6">
      <CardHeader title="Emitido y compensado por mes" subtitle={isEmpty ? undefined : 'En tCO₂e'} />
      {isEmpty ? (
        <p className="m-0 text-sm text-gray-600">
          Todavía no hay meses con viajes. El gráfico aparece cuando registras o compensas un vuelo.
        </p>
      ) : (
        <>
          <div className="ctv-bars w-full h-52" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 208 }}>
              <BarChart data={data} margin={{ top: 4, right: 0, left: -20, bottom: 0 }} barGap={2}>
                <CartesianGrid vertical={false} stroke="#e0e9e9" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#647675', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#647675', fontSize: 12 }} allowDecimals />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f0f5f5' }} />
                {SERIES.map((s) => (
                  <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} radius={[4, 4, 0, 0]} maxBarSize={18} isAnimationActive={false} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>

          <table className="sr-only">
            <caption>Emitido y compensado por mes, en tCO₂e</caption>
            <thead>
              <tr><th scope="col">Mes</th><th scope="col">Emitido</th><th scope="col">Compensado</th></tr>
            </thead>
            <tbody>
              {data.map((m, i) => (
                <tr key={`${m.month}-${i}`}>
                  <th scope="row">{m.month}</th>
                  <td>{fmtNum(m.emissions, 2)}</td>
                  <td>{fmtNum(m.compensated, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="m-0 mt-3 flex list-none gap-5 p-0 text-sm text-gray-600">
            {SERIES.map((s) => (
              <li key={s.key} className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: s.color }} aria-hidden="true" />
                {s.name}
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
};

export default EmissionEvolutionChart;
