import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Header from '../components/Header';
import ClipVivo from '../components/ClipVivo';
import Footer from '../components/Footer';
import QuickFlightCalculator, { type CabinCode } from '../components/QuickFlightCalculator';
import Boleto from '../components/viaje/Boleto';
import { flightFromEstimate, fmt, setFlight } from '../components/howItWorks/flight';
import { POPULAR_AIRPORTS, type EstimateResponse } from '../services/publicApi';
import './CalculatorPage.css';
import { useSeo } from '../../../shared/utils/useSeo';
import { PUBLIC_SEO } from '../../../shared/config/publicSeo';
import { useForceLightTheme } from '../../../shared/utils/useForceLightTheme';

/**
 * Página /calculadora: el formulario arriba y la cuenta debajo, con el mismo
 * boleto del inicio. El detalle del cálculo queda plegado; la explicación
 * larga vive en /metodologia.
 */
const CalculatorPage: React.FC = () => {
  const [emissions, setEmissions] = useState<EstimateResponse['emissions']>();

  // Los destinos del pie de página llegan con ?destino=MAD.
  const pedido = useSearchParams()[0].get('destino')?.toUpperCase();
  const destino = POPULAR_AIRPORTS.some((a) => a.code === pedido && a.code !== 'SCL') ? pedido : undefined;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [destino]);

  useSeo(PUBLIC_SEO['/calculadora']);
  useForceLightTheme();

  const handleEstimate = (res: EstimateResponse, request: { cabinCode: CabinCode }) => {
    setEmissions(res.emissions);
    setFlight(flightFromEstimate(res, request.cabinCode));
  };

  const handleError = () => {
    setEmissions(undefined);
    setFlight(null);
  };

  return (
    <div className="calcp">
      <Header transparentAtTop />
      <ClipVivo nombre="calculadora" className="clip--fondo calcp-cielo" portada />

      <main className="calcp-main">
        <h1 className="calcp-titulo">¿Cuánto emite tu vuelo?</h1>
        <QuickFlightCalculator key={destino} initialDestination={destino} variant="barra" onEstimate={handleEstimate} onError={handleError} />
        <Boleto animado="cifra" />

        <details className="calcp-detalle">
          <summary>Cómo se calculó</summary>
          <div className="calcp-detalle__texto">
            <p>
              Medimos la distancia en línea recta entre los dos aeropuertos y la multiplicamos por el factor de{' '}
              {emissions?.methodology ?? 'DEFRA'}, que cambia con el largo del vuelo y la clase de cabina. El
              resultado se multiplica por la cantidad de pasajeros.
            </p>
            {emissions?.withoutRf && (
              <p>
                El factor incluye el efecto adicional de volar en altura, llamado forzamiento radiativo. Sin ese
                efecto, este vuelo suma {fmt.kgNumber(emissions.withoutRf.kgCO2e)} kg CO₂e.
              </p>
            )}
            <p>El aporte depende del precio por tonelada del proyecto que elijas para compensar.</p>
            <Link to="/metodologia">Ver la metodología y la tabla de factores</Link>
          </div>
        </details>
      </main>

      <Footer />
    </div>
  );
};

export default CalculatorPage;
