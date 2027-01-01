import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  FaCheckCircle, FaSpinner, FaInfoCircle, FaMinus, FaPlus,
} from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import authService from '../services/authService';
import { findAirport, searchAirports, toMapPlace, type Airport } from '../services/airports';
import RouteMap, { type MapRoute } from '../../../shared/components/map/RouteMap';
import B2CLayout from './B2CLayout';
import CalculatorModeSwitch from './CalculatorModeSwitch';
import Rolling from '../../../shared/components/panel/Rolling';
import { cx, fmtCLP, fmtInt } from '../ui';
import './B2CCalculator.css';

/**
 * Calculadora de huella de un vuelo (área B2C): el formulario y, al lado, el
 * pasaje con la ruta, la huella y el costo, que cambian mientras se completa.
 * Estimar no guarda nada; el viaje se guarda al elegir proyecto o al pedirlo.
 * El pago ocurre en Proyectos y vuelve por PaymentResultPage.
 */
interface CalculationResult {
  status: string;
  meta: {
    tripType: string;
    distanceKmOneWay: number;
    distanceKmTotal: number;
    haulType: string;
    route: {
      origin: { code: string; city: string; country: string };
      destination: { code: string; city: string; country: string };
    };
  };
  emissions: {
    kgCO2e: number;
    tonCO2e: number;
    factorUsed: number;
    passengers: number;
  };
  /** Precio con el proyecto disponible más barato; null si ninguno tiene cupo. */
  pricing?: { fromTotalCLP: number } | null;
}

interface B2CCalculatorProps {
  projectId?: string | null;
}

const CABIN_OPTIONS = [
  { value: 'economy', label: 'Económica' },
  { value: 'premium_economy', label: 'Premium económica' },
  { value: 'business', label: 'Business' },
  { value: 'first', label: 'Primera' },
];

const API_URL = import.meta.env.VITE_APP_API_URL || import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debounced;
}

/** Buscador de aeropuertos con sugerencias, en la misma piel que las tarjetas de ruta del landing. */
const AirportSearchInput: React.FC<{
  id: string;
  value: Airport | null;
  onChange: (airport: Airport | null) => void;
  placeholder: string;
  label: string;
}> = ({ id, value, onChange, placeholder, label }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Airport[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const debouncedQuery = useDebounce(query, 300);

  // Si el aeropuerto llega desde fuera (precarga desde "Mis viajes"), mostrarlo en el campo.
  useEffect(() => {
    if (value) setQuery(`${value.city} (${value.code})`);
  }, [value]);

  useEffect(() => {
    if (debouncedQuery.length >= 2 && !value) {
      setIsLoading(true);
      searchAirports(debouncedQuery)
        .then((airports) => {
          setResults(airports);
          setShowResults(airports.length > 0);
        })
        .catch((err) => {
          console.error('Error buscando aeropuertos:', err);
          setResults([]);
        })
        .finally(() => setIsLoading(false));
    } else if (debouncedQuery.length < 2) {
      setResults([]);
      setShowResults(false);
    }
  }, [debouncedQuery, value]);

  const handleSelect = (airport: Airport) => {
    onChange(airport);
    setQuery(`${airport.city} (${airport.code})`);
    setShowResults(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    if (value && val !== `${value.city} (${value.code})`) onChange(null);
  };

  return (
    <div className="b2cc-field">
      <label htmlFor={id} className="b2cc-field-label">
        {label}
      </label>
      <div className={cx('b2cc-input-wrap', value ? 'b2cc-input-wrap--filled' : '')}>
        <input
          id={id}
          type="text"
          autoComplete="off"
          value={query}
          onChange={handleInputChange}
          onFocus={() => results.length > 0 && setShowResults(true)}
          onBlur={() => setTimeout(() => setShowResults(false), 200)}
          placeholder={placeholder}
          aria-autocomplete="list"
          aria-expanded={showResults}
          className="b2cc-input"
        />
        {isLoading ? (
          <span className="b2cc-input-status b2cc-input-status--loading">
            <FaSpinner aria-hidden="true" />
          </span>
        ) : value ? (
          <span className="b2cc-input-status b2cc-input-status--ok">
            <FaCheckCircle aria-label="Aeropuerto seleccionado" />
          </span>
        ) : null}
      </div>

      {showResults && results.length > 0 && (
        <ul className="b2cc-suggestions" role="listbox">
          {results.map((airport) => (
            <li key={airport.code}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleSelect(airport)}
                className="b2cc-suggestion"
              >
                <span className="b2cc-suggestion-code">{airport.code}</span>
                <span className="b2cc-suggestion-text">
                  <span className="b2cc-suggestion-city">{airport.city}</span>
                  <span className="b2cc-suggestion-name">{airport.name}</span>
                </span>
                <span className="b2cc-suggestion-country">{airport.country}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const EMPTY_FORM = {
  origin: null as Airport | null,
  destination: null as Airport | null,
  cabinCode: 'economy',
  passengers: 1,
  roundTrip: true,
};

interface TripInput {
  origin: Airport;
  destination: Airport;
  cabinCode: string;
  passengers: number;
  roundTrip: boolean;
}

/** Firma de un viaje, para saber si el formulario sigue siendo un viaje ya guardado. */
const tripKey = (t: TripInput) =>
  [t.origin.code, t.destination.code, t.cabinCode, t.passengers, t.roundTrip].join('|');

/** Pide la estimación. Con `save`, el backend además guarda el viaje en la cuenta. */
async function requestEstimate(
  trip: TripInput,
  { signal, save }: { signal?: AbortSignal; save?: { userId: string; token: string | null } } = {},
): Promise<CalculationResult & { calculationId?: string | null; message?: string }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (save?.token) headers.Authorization = `Bearer ${save.token}`;
  const response = await fetch(`${API_URL}/public/calculator/estimate`, {
    method: 'POST',
    headers,
    signal,
    body: JSON.stringify({
      origin: trip.origin.code,
      destination: trip.destination.code,
      cabinCode: trip.cabinCode,
      passengers: trip.passengers,
      roundTrip: trip.roundTrip,
      // Sin token ni userId el backend no guarda.
      userId: save?.userId,
      saveCalculation: Boolean(save),
    }),
  });
  return response.json();
}

const CALC_ERROR = 'No pudimos calcular. Revisa tu conexión y vuelve a intentarlo.';
/** Espera antes de estimar, para no pedir un cálculo por cada toque. */
const ESTIMATE_DELAY = 300;

const B2CCalculator: React.FC<B2CCalculatorProps> = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  /** Acción en curso: guardar el viaje, o guardarlo y pasar a elegir proyecto. */
  const [busy, setBusyState] = useState<'save' | 'compensate' | null>(null);
  // Dos clics seguidos llegan antes del nuevo render y guardarían el viaje dos veces.
  const busyRef = useRef(false);
  const setBusy = (next: typeof busy) => {
    busyRef.current = next !== null;
    setBusyState(next);
  };
  const [error, setError] = useState<string | null>(null);
  // Si se llega con un vuelo en la URL (desde el landing o "Mis viajes") se
  // calcula solo; mientras tanto no se pide otra estimación.
  const [autoCalculating, setAutoCalculating] = useState(
    () => Boolean(searchParams.get('origin') && searchParams.get('destination')),
  );

  const [formData, setFormData] = useState(EMPTY_FORM);
  // Cambia al reiniciar el formulario para que los buscadores de aeropuerto,
  // que guardan su propio texto, se monten de nuevo vacíos.
  const [formKey, setFormKey] = useState(0);

  const [estimate, setEstimate] = useState<{ trip: TripInput; key: string; data: CalculationResult } | null>(null);
  const [savedId, setSavedId] = useState<{ key: string; id: string } | null>(null);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [retry, setRetry] = useState(0);

  /**
   * Cálculo ya guardado para el viaje actual. El backend guarda un cálculo
   * nuevo cada vez que recibe userId, así que si el formulario sigue siendo
   * este viaje se recalcula sin userId y se reutiliza el id. Antes, llegar
   * desde "Mis viajes" y pulsar "Calcular huella" duplicaba el viaje.
   */
  const savedTrip = useRef<{ key: string; id: string } | null>(null);
  const markSaved = (value: { key: string; id: string } | null) => {
    savedTrip.current = value;
    setSavedId(value);
  };
  // URL ya procesada: en desarrollo StrictMode ejecuta los efectos dos veces,
  // y cada cálculo automático con userId terminaría guardado dos veces.
  const autoRanFor = useRef<string | null>(null);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const trip = useMemo<TripInput | null>(
    () => (formData.origin && formData.destination
      ? { ...formData, origin: formData.origin, destination: formData.destination }
      : null),
    [formData],
  );
  const key = trip && tripKey(trip);
  const estimateKey = estimate?.key;

  // Estimación en vivo: al cambiar cualquier dato del viaje, sin guardarlo.
  useEffect(() => {
    if (!trip || !key || autoCalculating || estimateKey === key) return;
    setError(null);
    const request = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const data = await requestEstimate(trip, { signal: request.signal });
        if (request.signal.aborted) return;
        if (data.status === 'success') setEstimate({ trip, key, data });
        else setError(data.message || 'No pudimos calcular las emisiones de este vuelo.');
      } catch (err) {
        if (request.signal.aborted) return;
        console.error('Error estimating:', err);
        setError(CALC_ERROR);
      }
    }, ESTIMATE_DELAY);
    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [trip, key, estimateKey, autoCalculating, retry]);

  /** Calcula el viaje y lo guarda en la cuenta. Devuelve lo que necesita Proyectos. */
  const runCalculation = async (input: TripInput) => {
    const inputKey = tripKey(input);
    const reuseId = savedTrip.current?.key === inputKey ? savedTrip.current.id : null;
    setError(null);
    setNeedsLogin(false);
    try {
      const save = !reuseId && user?.id
        ? { userId: user.id, token: await authService.getAccessToken() }
        : undefined;
      const data = await requestEstimate(input, { save });
      if (data.status === 'success') {
        const id: string | null = reuseId ?? data.calculationId ?? null;
        if (id) markSaved({ key: inputKey, id });
        else setNeedsLogin(true);
        setEstimate({ trip: input, key: inputKey, data });
        return { id, data };
      }
      setError(data.message || 'No pudimos calcular las emisiones de este vuelo.');
    } catch (err) {
      console.error('Error calculating:', err);
      setError(CALC_ERROR);
    }
    return null;
  };

  // Vuelo en la URL: precargar el formulario y calcular sin pedir otro clic.
  useEffect(() => {
    const origin = searchParams.get('origin');
    const destination = searchParams.get('destination');
    if (!origin || !destination) {
      // Se venía de una URL con vuelo y ahora no hay (p. ej. "Calcular CO₂"
      // en el menú lateral, que es la misma ruta): volver al formulario vacío
      // en vez de seguir mostrando el resultado anterior.
      if (autoRanFor.current !== null) {
        autoRanFor.current = null;
        markSaved(null);
        setFormData(EMPTY_FORM);
        setFormKey((k) => k + 1);
        setEstimate(null);
        setNeedsLogin(false);
        setError(null);
      }
      return;
    }

    const urlKey = searchParams.toString();
    if (autoRanFor.current === urlKey) return;
    autoRanFor.current = urlKey;

    const cabinCode = searchParams.get('cabin') || 'economy';
    const passengers = Math.max(1, parseInt(searchParams.get('passengers') || '1', 10) || 1);
    const roundTrip = searchParams.get('roundTrip') === 'true';
    const calcId = searchParams.get('calculationId');

    setFormData((prev) => ({ ...prev, cabinCode, passengers, roundTrip }));

    const prefillAndCalculate = async () => {
      try {
        const [originAirport, destAirport] = await Promise.all([findAirport(origin), findAirport(destination)]);
        if (!mounted.current) return;
        setFormData((prev) => ({
          ...prev,
          origin: originAirport ?? prev.origin,
          destination: destAirport ?? prev.destination,
        }));
        if (!originAirport || !destAirport) {
          setError('No encontramos uno de los aeropuertos de tu vuelo. Revísalo y calcula de nuevo.');
          return;
        }

        const urlTrip: TripInput = { origin: originAirport, destination: destAirport, cabinCode, passengers, roundTrip };
        if (calcId) markSaved({ key: tripKey(urlTrip), id: calcId });
        const id = (await runCalculation(urlTrip))?.id;

        // Deja el id en la URL: si el usuario recarga, se reutiliza en vez de
        // guardar el mismo viaje otra vez.
        if (id && id !== calcId && mounted.current) {
          const next = new URLSearchParams(searchParams);
          next.set('calculationId', id);
          autoRanFor.current = next.toString();
          setSearchParams(next, { replace: true });
        }
      } catch (err) {
        console.error('Error precargando el vuelo:', err);
        if (mounted.current) setError('No pudimos cargar tu vuelo. Revisa tu conexión y vuelve a intentarlo.');
      } finally {
        if (mounted.current) setAutoCalculating(false);
      }
    };
    prefillAndCalculate();
    // runCalculation y setSearchParams no cambian el resultado de este efecto:
    // solo debe reaccionar a una URL nueva.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const isSaved = Boolean(key && savedId?.key === key);

  const handleSave = async () => {
    if (!trip || busyRef.current) return;
    setBusy('save');
    await runCalculation(trip);
    if (mounted.current) setBusy(null);
  };

  const handleCompensate = async () => {
    if (!trip || busyRef.current) return;
    setBusy('compensate');
    const saved = isSaved && estimate?.key === key
      ? { id: savedId!.id, data: estimate!.data }
      : await runCalculation(trip);
    if (!mounted.current) return;
    setBusy(null);
    if (!saved?.id) return;
    const params = new URLSearchParams({
      calcId: saved.id,
      tons: String(saved.data.emissions.tonCO2e),
      kg: String(saved.data.emissions.kgCO2e),
    });
    navigate(`/b2c/projects?${params.toString()}`);
  };

  const { origin, destination } = formData;
  const from = useMemo(() => toMapPlace(origin), [origin]);
  const to = useMemo(() => toMapPlace(destination), [destination]);
  const routes = useMemo<MapRoute[]>(
    () => (from && to && from.code !== to.code ? [{ id: `${from.code}-${to.code}`, from, to, tone: 'plan' }] : []),
    [from, to],
  );
  const places = useMemo(() => [from, to].filter((p) => p !== null), [from, to]);

  // Al cambiar cabina o pasajeros la cifra anterior se atenúa hasta que llega
  // la nueva. Con otra ruta no se muestra: sería la huella de otro viaje.
  const fresh = Boolean(estimate && estimate.key === key);
  const sameRoute = Boolean(trip && estimate
    && estimate.trip.origin.code === trip.origin.code && estimate.trip.destination.code === trip.destination.code);
  const shown = sameRoute && !error ? estimate!.data : null;
  const price = shown?.pricing?.fromTotalCLP;
  const cabinLabel = CABIN_OPTIONS.find((c) => c.value === formData.cabinCode)?.label;
  const routeText = trip ? `${trip.origin.city} a ${trip.destination.city}` : '';

  return (
    <B2CLayout title="Calcular CO₂">
      <CalculatorModeSwitch active="flight" />
      <p className="sr-only" role="status">
        {fresh && shown
          ? `${routeText}, ${formData.roundTrip ? 'ida y vuelta' : 'solo ida'}: ${fmtInt(shown.emissions.kgCO2e)} kilos de CO₂e${price ? `, desde ${fmtCLP(price)}` : ''}.`
          : ''}
      </p>
      <div className="b2cc-live" key={formKey}>
        <form className="b2cc-trip" aria-label="Datos del vuelo" onSubmit={(e) => e.preventDefault()}>
          <div className="b2cc-trip-route">
            <h2 className="b2cc-live-title">¿A dónde vuelas?</h2>
            <div className="b2cc-row">
              <AirportSearchInput
                id="calc-origin"
                value={origin}
                onChange={(airport) => setFormData((prev) => ({ ...prev, origin: airport }))}
                placeholder="Ciudad o código, p. ej. SCL"
                label="Origen"
              />
              <AirportSearchInput
                id="calc-destination"
                value={destination}
                onChange={(airport) => setFormData((prev) => ({ ...prev, destination: airport }))}
                placeholder="Ciudad o código, p. ej. MAD"
                label="Destino"
              />
            </div>
          </div>

          <div className="b2cc-trip-options">
            <div>
              <span className="b2cc-field-label">Tipo de viaje</span>
              <div className="b2cc-toggle" role="group" aria-label="Tipo de viaje">
                <button
                  type="button"
                  aria-pressed={!formData.roundTrip}
                  onClick={() => setFormData((prev) => ({ ...prev, roundTrip: false }))}
                  className={cx('b2cc-toggle-btn', !formData.roundTrip && 'b2cc-toggle-btn--active')}
                >
                  Solo ida
                </button>
                <button
                  type="button"
                  aria-pressed={formData.roundTrip}
                  onClick={() => setFormData((prev) => ({ ...prev, roundTrip: true }))}
                  className={cx('b2cc-toggle-btn', formData.roundTrip && 'b2cc-toggle-btn--active')}
                >
                  Ida y vuelta
                </button>
              </div>
            </div>

            <fieldset className="b2cc-fieldset">
              <legend className="b2cc-field-label">Cabina</legend>
              <div className="b2cc-chip-group b2cc-chip-group--4">
                {CABIN_OPTIONS.map((cabin) => (
                  <button
                    key={cabin.value}
                    type="button"
                    aria-pressed={formData.cabinCode === cabin.value}
                    onClick={() => setFormData((prev) => ({ ...prev, cabinCode: cabin.value }))}
                    className={cx('b2cc-chip', formData.cabinCode === cabin.value && 'b2cc-chip--active')}
                  >
                    {cabin.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="b2cc-trip-passengers">
              <span className="b2cc-field-label">Pasajeros</span>
              <div className="b2cc-stepper">
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, passengers: Math.max(1, prev.passengers - 1) }))}
                  disabled={formData.passengers <= 1}
                  className="b2cc-stepper-btn"
                  aria-label="Quitar un pasajero"
                >
                  <FaMinus aria-hidden="true" />
                </button>
                <output className="b2cc-stepper-display" aria-live="polite">{formData.passengers}</output>
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, passengers: Math.min(10, prev.passengers + 1) }))}
                  disabled={formData.passengers >= 10}
                  className="b2cc-stepper-btn"
                  aria-label="Agregar un pasajero"
                >
                  <FaPlus aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </form>

        <section className="b2cc-ticket" aria-label="Tu viaje">
          <div className="b2cc-ticket-top">
            <RouteMap
              routes={routes}
              places={places}
              label={trip ? `Mapa de la ruta de ${routeText}` : 'Mapa de Sudamérica, sin ruta elegida'}
              className="b2cc-ticket-map"
            />
            <div className="b2cc-ticket-route">
              <div>
                <span className="b2cc-ticket-code" data-empty={!origin || undefined}>{origin?.code ?? 'Origen'}</span>
                <span className="b2cc-ticket-city">{origin?.city ?? 'Por elegir'}</span>
              </div>
              <div>
                <span className="b2cc-ticket-code" data-empty={!destination || undefined}>{destination?.code ?? 'Destino'}</span>
                <span className="b2cc-ticket-city">{destination?.city ?? 'Por elegir'}</span>
              </div>
            </div>
          </div>

          <div className="b2cc-ticket-stub">
            {error ? (
              <div role="alert" className="b2cc-error">
                <FaInfoCircle className="b2cc-error-icon" aria-hidden="true" />
                <span>
                  {error}
                  {trip && (
                    <button type="button" className="b2cc-link" onClick={() => { setEstimate(null); setRetry((n) => n + 1); }}>
                      Calcular de nuevo
                    </button>
                  )}
                </span>
              </div>
            ) : shown ? (
              <div className="b2cc-ticket-figures" data-stale={!fresh || undefined}>
                <div>
                  <span className="b2cc-ticket-label">Huella del viaje</span>
                  <strong className="b2cc-ticket-kg"><Rolling value={fmtInt(shown.emissions.kgCO2e)} /> <small>kg CO₂e</small></strong>
                </div>
                <div>
                  <span className="b2cc-ticket-label">Compensarla cuesta</span>
                  <strong className="b2cc-ticket-price">
                    {price ? <><small>desde</small> <Rolling value={fmtCLP(price)} /></> : <small>según el proyecto</small>}
                  </strong>
                </div>
                <p className="b2cc-ticket-meta">
                  {shown.meta.tripType === 'round_trip' ? 'Ida y vuelta' : 'Solo ida'} · {fmtInt(shown.meta.distanceKmTotal)} km ·{' '}
                  {fmtInt(shown.emissions.passengers)} {shown.emissions.passengers === 1 ? 'pasajero' : 'pasajeros'} · {cabinLabel}
                </p>
              </div>
            ) : (
              <p className="b2cc-ticket-hint">
                {trip || autoCalculating
                  ? 'Calculando la huella de tu vuelo…'
                  : 'Elige origen y destino: aquí verás la huella del viaje y cuánto cuesta compensarla.'}
              </p>
            )}

            <button type="button" onClick={handleCompensate} disabled={!fresh || Boolean(error) || Boolean(busy)} className="b2cc-submit-btn">
              {busy === 'compensate'
                ? <><FaSpinner className="b2cc-spin" aria-hidden="true" /> Guardando tu viaje…</>
                : 'Elegir proyecto para compensar'}
            </button>
            {isSaved ? (
              <p className="b2cc-ticket-saved" role="status">
                <FaCheckCircle aria-hidden="true" /> Guardado. <Link to="/b2c/flights">Ver en Mis viajes</Link>
              </p>
            ) : (
              <button type="button" onClick={handleSave} disabled={!fresh || Boolean(error) || Boolean(busy)} className="b2cc-btn-secondary">
                {busy === 'save' ? 'Guardando…' : 'Guardar y compensar después'}
              </button>
            )}
            {needsLogin && (
              <p className="b2cc-login-note" role="alert">Para compensar necesitas iniciar sesión: el cálculo se guarda en tu cuenta.</p>
            )}
            <p className="b2cc-ticket-method">
              Estimado con factores DEFRA 2025 y GHG Protocol. <Link to="/metodologia">Ver metodología</Link>
            </p>
          </div>
        </section>
      </div>
    </B2CLayout>
  );
};

export default B2CCalculator;
