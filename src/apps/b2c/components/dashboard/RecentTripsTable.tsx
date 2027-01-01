import React from 'react';
import { Link } from 'react-router-dom';
import { FaCheckCircle, FaClock } from 'react-icons/fa';
import { RecentTripItem } from '../../services/b2cApi';
import { Badge, Card, CardHeader, btn, fmtDate, fmtNum } from '../../ui';
import { tripModeLabel } from '../../utils/tripMode';

export const RecentTripsTable: React.FC<{ trips: RecentTripItem[] }> = ({ trips }) => (
  <Card>
    <CardHeader
      title="Viajes recientes"
      action={
        trips.length > 0 ? (
          <Link to="/b2c/flights" className={`${btn.ghost} -my-2`}>Ver todos</Link>
        ) : undefined
      }
    />

    {trips.length === 0 ? (
      <p className="m-0 text-sm text-gray-600">
        Aquí aparecen tus viajes cuando calculas el primero.{' '}
        <Link to="/b2c/calculator" className="font-semibold text-brand-700 underline">Calcular un vuelo</Link>
      </p>
    ) : (
      <table className="ctv-table">
        <thead>
          <tr>
            <th scope="col">Ruta</th>
            <th scope="col">Fecha</th>
            <th scope="col">Estado</th>
            <th scope="col" className="ctv-num">Huella</th>
          </tr>
        </thead>
        <tbody className="ctv-rows">
          {trips.slice(0, 4).map((trip) => (
            <tr key={trip.id}>
              <td data-label="Ruta" className="ctv-title">
                <span>
                  <Link to="/b2c/flights" className="inline-flex min-h-11 items-center sm:min-h-0 font-semibold text-gray-900 underline decoration-gray-300 underline-offset-4 hover:decoration-brand-900">
                    {trip.type === 'ground' ? (
                      tripModeLabel(trip.mode)
                    ) : (
                      <span className="font-mono">{trip.origin} → {trip.destination}</span>
                    )}
                  </Link>
                  <span className="text-gray-500">
                    {trip.type === 'ground' && trip.distanceKm > 0 && ` · ${fmtNum(trip.distanceKm, 1)} km`}
                    {trip.routeType && ` · ${trip.routeType}`}
                  </span>
                </span>
              </td>
              <td data-label="Fecha" className="text-gray-600 whitespace-nowrap">{fmtDate(trip.date)}</td>
              <td data-label="Estado">
                {trip.isCompensated ? (
                  <Badge tone="success" icon={FaCheckCircle}>Compensado</Badge>
                ) : (
                  <Badge tone="warning" icon={FaClock}>Pendiente</Badge>
                )}
              </td>
              <td data-label="Huella" className="ctv-num font-semibold text-gray-900">
                {fmtNum(trip.co2Tons, 2)} tCO₂e
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    )}
  </Card>
);

export default RecentTripsTable;
