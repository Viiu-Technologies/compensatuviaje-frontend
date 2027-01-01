/**
 * Datos de prueba de Transbank, visibles solo cuando Webpay está en
 * integración (entorno de pruebas o local). En la clase con estudiantes esta
 * ayuda solo aparecía en localhost: nadie la veía y el 62 % de los pagos no
 * terminó.
 *
 * El ambiente lo dice el backend (GET /public/config/payments); se pregunta
 * una sola vez por carga de página.
 */
import React, { useEffect, useState } from 'react';
import { fetchSiteConfig } from '../../../shared/services/siteConfig';

/** ¿Webpay está en modo de pruebas? Ante un error se asume que no (no muestra la ayuda), salvo en localhost. */
export function fetchIsSandbox(): Promise<boolean> {
  return fetchSiteConfig().then((c) => c.webpayEnvironment === 'integration');
}

export function useIsSandbox(): boolean {
  const [sandbox, setSandbox] = useState(false);
  useEffect(() => {
    let alive = true;
    fetchIsSandbox().then((v) => { if (alive) setSandbox(v); });
    return () => { alive = false; };
  }, []);
  return sandbox;
}

export const SandboxHelp: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-700 ${className}`}>
    <p className="m-0 font-semibold text-gray-900">Entorno de pruebas: no se cobra nada</p>
    <p className="m-0 mt-1">En Webpay usa estos datos de prueba de Transbank, no tu tarjeta real:</p>
    <ol className="mt-2 mb-0 list-decimal pl-5 space-y-0.5">
      <li>
        Elige <b>Tarjeta de crédito</b> → número <span className="font-mono">4051 8856 0044 6623</span>, CVV{' '}
        <span className="font-mono">123</span>, cualquier fecha futura.
      </li>
      <li>
        En el banco simulado: RUT <span className="font-mono">11.111.111-1</span>, clave <span className="font-mono">123</span>.
      </li>
      <li>Presiona <b>Aceptar</b> en ambas pantallas (no "Rechazar").</li>
    </ol>
  </div>
);

export default SandboxHelp;
