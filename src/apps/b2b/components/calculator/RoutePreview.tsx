import React from 'react';
import type { Airport } from '../../services/airportService';
import { fmtInt } from '../../ui';
import './calculator.css';

/** Distancia en línea recta sobre la Tierra, en km. */
const distanceKm = (a: Airport, b: Airport) => {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
};

/** La ruta elegida sobre una foto de la Patagonia. El arco se dibuja una vez por ruta. */
const RoutePreview: React.FC<{ origin: Airport | null; destination: Airport | null }> = ({ origin, destination }) => {
  const ready = origin && destination;
  return (
    <div className="relative flex min-h-56 flex-col justify-end overflow-hidden rounded-xl bg-brand-900 text-white lg:h-full">
      <img src="/images/projects/ref-patagonia.webp" alt="" width={960} height={560} decoding="async" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-linear-to-t from-brand-950 from-35% to-brand-950/20" aria-hidden="true" />
      <div className="relative p-5 sm:p-6">
        {ready && (
          <svg key={`${origin.code}-${destination.code}`} viewBox="0 0 320 96" className="mb-1 block h-auto w-full" aria-hidden="true">
            <path d="M14 84 Q160 -34 306 84" pathLength={1} className="b2b-arc" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="14" cy="84" r="6" fill="#fff" />
            <circle cx="306" cy="84" r="6" fill="#fff" />
          </svg>
        )}
        {ready ? (
          <div className="flex items-end justify-between gap-4">
            <p className="m-0"><span className="block font-display text-xl font-semibold">{origin.code}</span><span className="text-sm">{origin.city}</span></p>
            <p className="m-0 text-center font-display text-3xl font-semibold tabular-nums">{fmtInt(Math.round(distanceKm(origin, destination)))} km</p>
            <p className="m-0 text-right"><span className="block font-display text-xl font-semibold">{destination.code}</span><span className="text-sm">{destination.city}</span></p>
          </div>
        ) : (
          <p className="m-0 max-w-[30ch] text-base">{origin || destination ? 'Falta un aeropuerto para trazar la ruta.' : 'Elige de dónde sale y a dónde llega el vuelo.'}</p>
        )}
      </div>
    </div>
  );
};

export default RoutePreview;
