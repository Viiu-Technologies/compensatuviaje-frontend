import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HiArrowRight, HiSwitchHorizontal, HiSparkles, HiInformationCircle, HiChevronDown } from 'react-icons/hi';
import { FaPlane, FaUsers, FaLeaf, FaTree } from 'react-icons/fa';
import {
  estimateEmissions,
  POPULAR_AIRPORTS,
  EstimateResponse,
} from '../services/publicApi';
import { useAuth } from '../../auth/context/AuthContext';
import './QuickFlightCalculator.css';
import { getErrorMessage } from '../../../shared/utils/errorHandler';
import AirportPicker from './AirportPicker';
import type { AirportOption } from '../services/publicApi';

const QUICK_ROUTES = [
  { origin: 'SCL', destination: 'LIM', label: 'Santiago → Lima' },
  { origin: 'SCL', destination: 'BUE', label: 'Santiago → Bs. Aires' },
  { origin: 'SCL', destination: 'MIA', label: 'Santiago → Miami' },
  { origin: 'SCL', destination: 'MAD', label: 'Santiago → Madrid' },
];

/* Hoja orgánica SVG decorativa para el fondo */
const EcoWatermarkLeaf: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    className={`qfc-watermark-leaf ${className}`}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      d="M20 4C11.5 3.5 4.5 10.5 3.5 20C13 21 20 14 20 4Z"
      fill="currentColor"
    />
    <path
      d="M3.5 20C9.5 14 14.5 9 20 4"
      stroke="#ffffff"
      strokeWidth="1.2"
      strokeLinecap="round"
      opacity="0.6"
    />
  </svg>
);

export type CabinCode = 'economy' | 'premium_economy' | 'business' | 'first';

export interface QuickFlightCalculatorProps {
  onCompensationSelect?: (data: EstimateResponse) => void;
  /** Avisa cada cálculo exitoso. La página /calculadora lo usa para mostrar
   *  la versión de la metodología que devolvió el backend; el hero, para que
   *  "Cómo funciona" cuente el mismo vuelo. `cabinCode` va aparte porque la
   *  respuesta no lo incluye. */
  onEstimate?: (data: EstimateResponse, request: { cabinCode: CabinCode }) => void;
  /** Avisa que el último cálculo falló: quien muestre el vuelo debe dejar de
   *  presentarlo como el de la persona. */
  onError?: () => void;
  /** `compact`: card angosta para ir junto a un titular (la ventanilla del
   *  inicio). `barra`: solo los controles, a todo el ancho; el resultado lo
   *  muestra quien la usa. Misma lógica y estado en las tres. */
  variant?: 'default' | 'compact' | 'barra';
  /** Solo en `compact`: el botón principal pasa a ser «Volar esta ruta» y
   *  «Compensar huella» queda como enlace. */
  onFly?: () => void;
}

export const QuickFlightCalculator: React.FC<QuickFlightCalculatorProps> = ({
  onCompensationSelect,
  onEstimate,
  onError,
  variant = 'default',
  onFly,
}) => {
  const barra = variant === 'barra';
  const compact = variant !== 'default';
  const { user } = useAuth();
  const navigate = useNavigate();
  // En una ref para no recrear `calculate` cada vez que el padre re-renderiza.
  const onEstimateRef = useRef(onEstimate);
  onEstimateRef.current = onEstimate;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  const [origin, setOrigin] = useState('SCL');
  const [destination, setDestination] = useState('LIM');
  const [cabinCode, setCabinCode] = useState<CabinCode>('economy');
  const [passengers, setPassengers] = useState(1);
  const [roundTrip, setRoundTrip] = useState(false);

  const [loading, setLoading] = useState(false);
  const [estimate, setEstimate] = useState<EstimateResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Aeropuertos elegidos en el buscador que no están entre los populares: se
  // guardan para mostrar su ciudad y nombre en la tarjeta.
  const [searchedAirports, setSearchedAirports] = useState<AirportOption[]>([]);
  const knownAirports = useMemo(() => [...POPULAR_AIRPORTS, ...searchedAirports], [searchedAirports]);

  const originAirport = useMemo(
    () => knownAirports.find((a) => a.code === origin) || POPULAR_AIRPORTS[0],
    [origin, knownAirports]
  );
  const destAirport = useMemo(
    () => knownAirports.find((a) => a.code === destination) || POPULAR_AIRPORTS[1],
    [destination, knownAirports]
  );

  const rememberAirport = (airport: AirportOption) => {
    if (!knownAirports.some((a) => a.code === airport.code)) {
      setSearchedAirports((prev) => [...prev, airport]);
    }
  };

  // Si se cambia el vuelo varias veces seguidas, solo cuenta la última consulta.
  const lastRequest = useRef(0);

  const calculate = useCallback(
    async (orig: string, dest: string, cabin: typeof cabinCode, pax: number, isRound: boolean) => {
      const request = ++lastRequest.current;
      const outdated = () => request !== lastRequest.current;
      // Sin resultado para esta ruta, la cifra de la anterior confundiría.
      const fail = (message: string) => {
        setEstimate(null);
        setError(message);
        onErrorRef.current?.();
      };
      if (orig === dest) {
        setLoading(false);
        fail('El origen y destino no pueden ser el mismo aeropuerto');
        return;
      }
      setError(null);
      setLoading(true);

      try {
        const res = await estimateEmissions({
          origin: orig,
          destination: dest,
          cabinCode: cabin,
          passengers: pax,
          roundTrip: isRound,
          userId: user?.id,
        });
        if (outdated()) return;

        if (res.status === 'success') {
          setEstimate(res);
          onEstimateRef.current?.(res, { cabinCode: cabin });
        } else {
          fail(getErrorMessage(res,'No pudimos calcular las emisiones de este vuelo. Prueba con otra ruta.'));
        }
      } catch (err: any) {
        if (outdated()) return;
        fail(getErrorMessage(err,'No pudimos conectar con la calculadora. Revisa tu conexión e inténtalo de nuevo.'));
      } finally {
        if (!outdated()) setLoading(false);
      }
    },
    [user?.id]
  );

  useEffect(() => {
    calculate(origin, destination, cabinCode, passengers, roundTrip);
    // Al salir de la página, una respuesta pendiente ya no debe cambiar el vuelo.
    return () => {
      lastRequest.current++;
    };
  }, []);

  const handleSwapAirports = () => {
    const prevOrigin = origin;
    const prevDestination = destination;
    setOrigin(prevDestination);
    setDestination(prevOrigin);
    calculate(prevDestination, prevOrigin, cabinCode, passengers, roundTrip);
  };

  const handleQuickRoute = (o: string, d: string) => {
    setOrigin(o);
    setDestination(d);
    calculate(o, d, cabinCode, passengers, roundTrip);
  };

  const handleCabinChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value as typeof cabinCode;
    setCabinCode(val);
    calculate(origin, destination, val, passengers, roundTrip);
  };

  const handlePaxChange = (delta: number) => {
    const next = Math.max(1, Math.min(50, passengers + delta));
    setPassengers(next);
    calculate(origin, destination, cabinCode, next, roundTrip);
  };

  const handleRoundTripToggle = (val: boolean) => {
    setRoundTrip(val);
    calculate(origin, destination, cabinCode, passengers, val);
  };

  // Todo lo que muestra el panel sale del backend de la calculadora. Antes el
  // precio era US$25/t fijo (el cobro real es en CLP y depende del proyecto),
  // los árboles usaban otra fórmula (kg ÷ 22) y, mientras cargaba, se veía un
  // resultado inventado (308,5 kg, 2.453 km).
  const emissions = estimate?.emissions;
  const pricing = estimate?.pricing ?? null;
  const trees = estimate?.equivalencies?.trees;
  const fmtCLP = (n: number) =>
    new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(n);

  /**
   * Lleva el vuelo recien calculado a la calculadora B2C, que ya sabe leer
   * estos parametros (mismo contrato que usa "Mis Viajes").
   *
   * Antes, este boton hacia scroll a #proyectos y las tarjetas de esa seccion
   * enlazaban de vuelta a #calculadora: el usuario quedaba dando vueltas por
   * la landing sin llegar nunca a compensar. /b2c/calculator esta protegida,
   * asi que quien no tenga sesion pasa por login y vuelve aqui con sus datos
   * intactos (B2CProtectedRoute guarda el destino en state.from).
   */
  const buildCompensationUrl = useCallback(() => {
    const params = new URLSearchParams({
      origin,
      destination,
      cabin: cabinCode,
      passengers: String(passengers),
      roundTrip: String(roundTrip),
    });
    return `/b2c/calculator?${params.toString()}`;
  }, [origin, destination, cabinCode, passengers, roundTrip]);

  const handleCompensateClick = () => {
    // El callback tiene prioridad: es la API publica del componente y puede
    // estar gestionando el flujo desde fuera (por ejemplo, un modal).
    if (onCompensationSelect && estimate) {
      onCompensationSelect(estimate);
      return;
    }
    navigate(buildCompensationUrl());
  };

  return (
    <div
      className={`qfc-card${compact ? ' qfc-card--compact' : ''}${barra ? ' qfc-card--barra' : ''}`}
      aria-label="Calculadora de emisiones de vuelos"
    >
      {/* Fondo ambiental sutil con marcas de agua orgánicas no invasivas */}
      {!compact && (
        <div className="qfc-ambient-bg" aria-hidden="true">
          <EcoWatermarkLeaf className="qfc-watermark-leaf--top" />
          <EcoWatermarkLeaf className="qfc-watermark-leaf--bottom" />
        </div>
      )}

      {/* ── Cabecera Espaciosa ── */}
      <div className="qfc-header">
        {compact ? (
          <div className="qfc-header-info">
            <span className="qfc-header-title">{barra ? 'Tu vuelo' : 'Huella de tu vuelo'}</span>
          </div>
        ) : (
          <div className="qfc-header-info">
            <span className="qfc-indicator-dot" aria-hidden="true" />
            <span className="qfc-header-title">Calculadora de huella aérea</span>
            <span className="qfc-header-sep">·</span>
            <span className="qfc-header-meta">{emissions?.methodology ?? 'DEFRA'} & GHG Protocol</span>
          </div>
        )}

        <div className="qfc-trip-toggle" role="radiogroup" aria-label="Tipo de trayecto">
          <button
            type="button"
            className={`qfc-toggle-btn ${!roundTrip ? 'qfc-toggle-btn--active' : ''}`}
            onClick={() => handleRoundTripToggle(false)}
            role="radio"
            aria-checked={!roundTrip}
          >
            Solo ida
          </button>
          <button
            type="button"
            className={`qfc-toggle-btn ${roundTrip ? 'qfc-toggle-btn--active' : ''}`}
            onClick={() => handleRoundTripToggle(true)}
            role="radio"
            aria-checked={roundTrip}
          >
            Ida y vuelta
          </button>
        </div>
      </div>

      {/* ── Selector de Ruta: Tarjetas Amplias de Origen y Destino ── */}
      <div className="qfc-route-section">
        {/* Tarjeta Origen */}
        <AirportPicker
          label="Origen"
          icon={<FaPlane className="qfc-tag-icon qfc-tag-icon--depart" aria-hidden="true" />}
          value={originAirport}
          excludeCode={destination}
          onSelect={(airport) => {
            rememberAirport(airport);
            setOrigin(airport.code);
            calculate(airport.code, destination, cabinCode, passengers, roundTrip);
          }}
        />

        {/* Botón de Intercambio Central */}
        <div className="qfc-swap-container">
          <button
            type="button"
            className="qfc-swap-button"
            onClick={handleSwapAirports}
            aria-label="Invertir origen y destino"
            title="Invertir ruta"
          >
            <HiSwitchHorizontal aria-hidden="true" />
          </button>
        </div>

        {/* Tarjeta Destino */}
        <AirportPicker
          label="Destino"
          icon={<FaPlane className="qfc-tag-icon qfc-tag-icon--arrive" aria-hidden="true" />}
          value={destAirport}
          excludeCode={origin}
          onSelect={(airport) => {
            rememberAirport(airport);
            setDestination(airport.code);
            calculate(origin, airport.code, cabinCode, passengers, roundTrip);
          }}
        />
      </div>

      {/* ── Parámetros de Vuelo: Cabina & Pasajeros con Espacio Holgado ── */}
      <div className="qfc-config-row">
        <div className="qfc-config-block qfc-config-block--cabin">
          <label htmlFor="qfc-cabin-select" className="qfc-config-label">
            {compact ? 'Cabina' : 'Clase de cabina'}
          </label>
          <div className="qfc-select-wrapper">
            <select
              id="qfc-cabin-select"
              className="qfc-custom-select"
              value={cabinCode}
              onChange={handleCabinChange}
            >
              <option value="economy">Económica</option>
              <option value="premium_economy">Premium economy</option>
              <option value="business">Ejecutiva</option>
              <option value="first">Primera clase</option>
            </select>
            <HiChevronDown className="qfc-select-icon" aria-hidden="true" />
          </div>
        </div>

        <div className="qfc-config-block qfc-config-block--pax">
          <span className="qfc-config-label">
            {!compact && <FaUsers aria-hidden="true" />}
            {compact ? 'Pasajeros' : 'Número de pasajeros'}
          </span>
          <div className="qfc-stepper">
            <button
              type="button"
              className="qfc-stepper-btn"
              onClick={() => handlePaxChange(-1)}
              disabled={passengers <= 1}
              aria-label="Disminuir pasajero"
            >
              −
            </button>
            <span className="qfc-stepper-display">
              <strong>{passengers}</strong> {passengers === 1 ? 'pasajero' : 'pasajeros'}
            </span>
            <button
              type="button"
              className="qfc-stepper-btn"
              onClick={() => handlePaxChange(1)}
              disabled={passengers >= 50}
              aria-label="Aumentar pasajero"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* ── Rutas Frecuentes / Sugeridas (Barra limpia y espaciosa) ── */}
      {(!compact || barra) && (
      <div className="qfc-quick-routes-bar">
        <span className="qfc-routes-label">{barra ? 'Desde Santiago a' : 'Rutas frecuentes:'}</span>
        <div className="qfc-routes-list">
          {QUICK_ROUTES.map((r) => {
            const isActive = origin === r.origin && destination === r.destination;
            return (
              <button
                key={r.label}
                type="button"
                className={`qfc-route-chip ${isActive ? 'qfc-route-chip--active' : ''}`}
                onClick={() => handleQuickRoute(r.origin, r.destination)}
                aria-label={barra ? r.label.replace('→', 'a') : undefined}
                aria-pressed={isActive}
              >
                {barra ? r.label.split('→ ')[1] : r.label}
              </button>
            );
          })}
        </div>
      </div>
      )}

      {/* Mensaje de Error si aplica */}
      {error && (
        <div className="qfc-error" role="alert">
          <HiInformationCircle aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {barra ? (
        <p className="qfc-oculto" role="status">
          {loading
            ? 'Calculando la huella de tu vuelo'
            : !error && emissions && `Huella: ${emissions.kgCO2e.toLocaleString('es-CL')} kg CO₂e`}
        </p>
      ) : compact ? (
        <>
          {/* ── Resultado compacto: huella y aporte en una fila, botón debajo ── */}
          <div
            className={`qfc-compact-result${loading ? ' qfc-impact-panel--loading' : ''}`}
            aria-live="polite"
            aria-busy={loading}
          >
            {emissions ? (
              <>
                <div className="qfc-compact-metric">
                  <div className="qfc-metric-value-row">
                    <span className="qfc-metric-number">{emissions.kgCO2e.toLocaleString('es-CL')}</span>
                    <span className="qfc-metric-unit">kg CO₂e</span>
                  </div>
                  {estimate?.meta?.distanceKmTotal ? (
                    <span className="qfc-compact-sub">
                      en {Math.round(estimate.meta.distanceKmTotal).toLocaleString('es-CL')} km
                    </span>
                  ) : null}
                </div>
                {pricing && (
                  <div className="qfc-compact-price">
                    <span className="qfc-price-amount">{fmtCLP(pricing.fromTotalCLP)}</span>
                    <span className="qfc-compact-sub">aporte mínimo</span>
                  </div>
                )}
              </>
            ) : (
              <span className="qfc-compact-sub">
                {loading ? 'Calculando la huella de tu vuelo' : 'Elige una ruta para calcular su huella'}
              </span>
            )}
          </div>

          {onFly ? (
            <div className="qfc-compact-actions">
              <button type="button" className="qfc-compensate-btn" onClick={onFly} disabled={loading || !estimate}>
                Volar esta ruta
              </button>
              <Link className="qfc-compact-link" to={buildCompensationUrl()}>Compensar huella</Link>
            </div>
          ) : (
            <button type="button" className="qfc-compensate-btn" onClick={handleCompensateClick}>
              Compensar huella
            </button>
          )}

          <p className="qfc-compact-note">
            Factores <Link to="/metodologia">{emissions?.methodology ?? 'DEFRA'}</Link>. Certificado verificable.
          </p>
        </>
      ) : (
      <div className={`qfc-impact-panel ${loading ? 'qfc-impact-panel--loading' : ''}`}>
        {/* Columna 1: Métrica Principal */}
        <div className="qfc-impact-metric">
          <span className="qfc-metric-caption">Huella de carbono calculada</span>
          <div className="qfc-metric-value-row">
            <span className="qfc-metric-number">
              {emissions ? emissions.kgCO2e.toLocaleString('es-CL') : '—'}
            </span>
            <div className="qfc-metric-unit-group">
              <span className="qfc-metric-unit">kg CO₂e</span>
              {emissions && (
                <span className="qfc-metric-ton">
                  ({emissions.tonCO2e.toLocaleString('es-CL', { maximumFractionDigits: 3 })} t)
                </span>
              )}
            </div>
          </div>
          <p className="qfc-metric-sub">
            {estimate?.meta?.distanceKmTotal
              ? `${Math.round(estimate.meta.distanceKmTotal).toLocaleString('es-CL')} km de vuelo · `
              : ''}
            {roundTrip ? 'Ida y vuelta' : 'Trayecto de ida'}
            {' · '}
            <Link to="/metodologia" style={{ color: 'inherit', textDecoration: 'underline' }}>
              {emissions?.methodology || 'DEFRA 2025'}
            </Link>
          </p>
          {emissions?.withoutRf && (
            <p className="qfc-metric-sub">
              Incluye el efecto de volar en altura (forzamiento radiativo). Sin él: {emissions.withoutRf.kgCO2e.toLocaleString('es-CL')} kg CO₂e.
            </p>
          )}
        </div>

        {/* Columna 2: Equivalencia Positiva */}
        <div className="qfc-impact-context">
          <div className="qfc-eco-box">
            <div className="qfc-eco-icon-wrap" aria-hidden="true">
              <FaTree />
            </div>
            <div className="qfc-eco-info">
              <span className="qfc-eco-title">Impacto equivalente</span>
              <span className="qfc-eco-detail">
                {trees !== undefined ? (
                  <>
                    Lo que absorben <strong>~{trees.toLocaleString('es-CL')} {trees === 1 ? 'árbol urbano' : 'árboles urbanos'}</strong> en un año (US EPA)
                  </>
                ) : (
                  'Calcula tu vuelo para ver su equivalencia'
                )}
              </span>
            </div>
          </div>
          <span className="qfc-verified-note">
            <HiSparkles aria-hidden="true" />
            Compensable en proyectos evaluados por Veritas AI
          </span>
        </div>

        {/* Columna 3: Aporte & Llamado a la Acción */}
        <div className="qfc-impact-action">
          {pricing && (
            <div className="qfc-action-price">
              <span className="qfc-price-caption">Tu aporte, desde</span>
              <div className="qfc-price-row">
                <span className="qfc-price-amount">{fmtCLP(pricing.fromTotalCLP)}</span>
                <span className="qfc-price-currency">CLP</span>
              </div>
            </div>
          )}

          <button
            type="button"
            className="qfc-compensate-btn"
            onClick={handleCompensateClick}
          >
            <FaLeaf aria-hidden="true" />
            <span>Compensar huella</span>
            <HiArrowRight aria-hidden="true" />
          </button>
        </div>
      </div>
      )}
    </div>
  );
};

export default QuickFlightCalculator;

