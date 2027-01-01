import React from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fmtInt, fmtNum } from '../../ui';
import type { MonthPoint } from './summaryData';

const flightsText = (n: number) => `${fmtInt(n)} ${n === 1 ? 'vuelo' : 'vuelos'}`;

const ChartTooltip: React.FC<{ active?: boolean; payload?: { payload: MonthPoint }[] }> = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const { name, tons, flights } = payload[0].payload;
  return (
    <div className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
      <p className="m-0 font-semibold text-gray-900 first-letter:uppercase">{name}</p>
      <p className="m-0 text-gray-700 tabular-nums">{fmtNum(tons, 2)} tCO₂e en {flightsText(flights)}</p>
    </div>
  );
};

const MonthlyEmissions: React.FC<{ points: MonthPoint[] }> = ({ points }) => (
  <>
    <div className="ctv-bars h-60 w-full" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 240 }}>
        <BarChart data={points} margin={{ top: 4, right: 0, left: -20, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#e0e9e9" />
          <XAxis dataKey="key" tickFormatter={(key) => points.find((p) => p.key === key)?.label ?? ''} axisLine={false} tickLine={false} tick={{ fill: '#647675', fontSize: 12 }} />
          <YAxis axisLine={false} tickLine={false} tick={{ fill: '#647675', fontSize: 12 }} tickFormatter={(v) => fmtNum(v)} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f0f5f5' }} />
          <Bar dataKey="tons" fill="#073d3d" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
    <table className="sr-only">
      <caption>Emisiones por mes, en tCO₂e</caption>
      <thead>
        <tr><th scope="col">Mes</th><th scope="col">Emisiones</th><th scope="col">Vuelos</th></tr>
      </thead>
      <tbody>
        {points.map((p) => (
          <tr key={p.key}><th scope="row">{p.name}</th><td>{fmtNum(p.tons, 2)}</td><td>{fmtInt(p.flights)}</td></tr>
        ))}
      </tbody>
    </table>
  </>
);

export default MonthlyEmissions;
