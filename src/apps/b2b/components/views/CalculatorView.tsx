import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import RouteMap, { type MapPlace, type MapRoute } from '../../../../shared/components/map/RouteMap';
import Rolling from '../../../../shared/components/panel/Rolling';
import type { Airport } from '../../services/airportService';
import calculatorService, { CABIN_LABELS, type CabinClass, type CalculationResponse } from '../../services/calculatorService';
import { btn, cx, fmtCLP, fmtInt, fmtKgAuto, fmtNum, labelCls } from '../../ui';
import AirportField from '../calculator/AirportField';
import { plural, tab } from '../viewKit';

const CABINS: CabinClass[] = ['economy', 'business', 'first'];
const MAX_PASSENGERS = 9;
/** Espera antes de estimar, para no pedir un cálculo por cada toque. */
const ESTIMATE_DELAY = 300;

const toPlace = (a: Airport): MapPlace => ({ code: a.code, name: a.city, lat: Number(a.lat), lon: Number(a.lon) });

/** Opción de un grupo: todo el recuadro es el área de toque. */
const Option: React.FC<{ name: string; checked: boolean; onSelect: () => void; children: React.ReactNode }> = ({ name, checked, onSelect, children }) => (
  <label
    className={cx(
      'flex min-h-11 cursor-pointer items-center gap-2 rounded-sm border px-2.5 text-base font-medium transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-700',
      checked ? 'border-brand-900 bg-[#efe7d5] text-gray-900' : 'border-gray-400 bg-white text-gray-700 hover:bg-gray-50',
    )}
  >
    <input type="radio" name={name} checked={checked} onChange={onSelect} className="size-4 flex-shrink-0 accent-brand-900 outline-none" />
    {children}
  </label>
);

/** La ruta se traza y se calcula mientras se completa el formulario. Estimar no guarda nada. */
const CalculatorView: React.FC<{ onNavigate?: (tab: string) => void }> = () => {
  const [origin, setOrigin] = useState<Airport | null>(null);
  const [destination, setDestination] = useState<Airport | null>(null);
  const [cabin, setCabin] = useState<CabinClass>('economy');
  const [passengers, setPassengers] = useState(1);
  const [roundTrip, setRoundTrip] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [estimate, setEstimate] = useState<{ key: string; data: CalculationResponse } | null>(null);
  const [error, setError] = useState<{ key: string; text: string } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);

  const same = Boolean(origin && destination && origin.code === destination.code);
  const key = origin && destination && !same ? [origin.code, destination.code, cabin, passengers, roundTrip].join('|') : null;

  useEffect(() => {
    if (!key || !origin || !destination) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const data = await calculatorService.calculateEmissions({
          origin: origin.code,
          destination: destination.code,
          cabinCode: cabin,
          passengers,
          roundTrip,
        });
        if (data.status !== 'success') throw new Error(data.message);
        if (active) setEstimate({ key, data });
      } catch (err: any) {
        if (active) setError({ key, text: err?.message || 'No pudimos conectar con el servidor.' });
      }
    }, ESTIMATE_DELAY);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
    // key resume todos los datos del viaje.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  const routes = useMemo<MapRoute[]>(
    () => (origin && destination && !same
      ? [{ id: `${origin.code}-${destination.code}`, from: toPlace(origin), to: toPlace(destination), tone: 'plan' }]
      : []),
    [origin, destination, same],
  );
  const places = useMemo(() => [origin, destination].flatMap((a) => (a ? [toPlace(a)] : [])), [origin, destination]);

  const startOver = () => {
    setOrigin(null);
    setDestination(null);
    setCabin('economy');
    setPassengers(1);
    setRoundTrip(false);
    setEstimate(null);
    setFormKey((k) => k + 1);
    heading.current?.focus();
  };

  const failed = error !== null && error.key === key;
  // Mientras llega la cifra nueva queda la anterior, atenuada.
  const shown = key && !failed ? estimate?.data ?? null : null;
  const stale = shown !== null && estimate?.key !== key;
  const price = shown?.pricing?.fromTotalCLP ?? 0;
  const hint = same
    ? 'El origen y el destino son el mismo aeropuerto.'
    : origin || destination ? 'Falta un aeropuerto para trazar la ruta.' : 'Elige de dónde sale y a dónde llega el vuelo.';
  const stepButton = 'inline-flex size-11 cursor-pointer items-center justify-center rounded-sm border border-gray-500 bg-white text-xl text-brand-900 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-not-allowed disabled:opacity-50';

  return (
    <div className="carta">
      <form className="carta-margen !gap-5" onSubmit={(e) => e.preventDefault()}>
        <div>
          <h2 ref={heading} tabIndex={-1} className="text-2xl leading-tight outline-none!">¿Qué vuelo quieres calcular?</h2>
          <p className="!mt-2 text-base text-gray-700">
            Para muchos vuelos, conviene <Link to={tab('manifiestos')} className="font-semibold text-brand-700 underline underline-offset-4">subir una planilla</Link>.
          </p>
        </div>
        <div key={formKey} className="flex flex-col gap-4">
          <AirportField label="Origen" value={origin} onChange={setOrigin} />
          <AirportField label="Destino" value={destination} onChange={setDestination} />
        </div>
        <fieldset className="m-0 border-0 p-0">
          <legend className={labelCls}>Tramos</legend>
          <div className="grid grid-cols-2 gap-2">
            <Option name="trip" checked={!roundTrip} onSelect={() => setRoundTrip(false)}>Solo ida</Option>
            <Option name="trip" checked={roundTrip} onSelect={() => setRoundTrip(true)}>Ida y vuelta</Option>
          </div>
        </fieldset>
        <fieldset className="m-0 border-0 p-0">
          <legend className={labelCls}>Clase</legend>
          <div className="grid gap-2">
            {CABINS.map((c) => <Option key={c} name="cabin" checked={cabin === c} onSelect={() => setCabin(c)}>{CABIN_LABELS[c]}</Option>)}
          </div>
        </fieldset>
        <div role="group" aria-labelledby="calc-pax" className="flex items-center justify-between gap-4">
          <p id="calc-pax" className={cx(labelCls, '!mb-0')}>Pasajeros</p>
          <div className="flex items-center gap-3">
            <button type="button" className={stepButton} aria-label="Quitar un pasajero" disabled={passengers <= 1} onClick={() => setPassengers((n) => n - 1)}>−</button>
            <output aria-live="polite" className="w-6 text-center font-display text-2xl font-semibold text-gray-900 tabular-nums">{passengers}</output>
            <button type="button" className={stepButton} aria-label="Agregar un pasajero" disabled={passengers >= MAX_PASSENGERS} onClick={() => setPassengers((n) => n + 1)}>+</button>
          </div>
        </div>
      </form>

      <div className="carta-mapa">
        <div className="carta-titulo">
          <h2>{origin && destination && !same ? `${origin.city} – ${destination.city}` : 'Tu ruta'}</h2>
          <p>
            {shown && !stale
              ? `${fmtInt(shown.meta.distanceKmTotal)} km ${shown.meta.tripType === 'round_trip' ? 'entre ida y vuelta' : 'de ida'}, ${plural(shown.emissions.passengers, 'pasajero', 'pasajeros')} en ${CABIN_LABELS[cabin].toLowerCase()}.`
              : key ? 'Midiendo la ruta.' : hint}
          </p>
        </div>
        <RouteMap
          chart
          className="carta-lienzo"
          routes={routes}
          places={places}
          label={routes.length > 0 ? `Mapa de la ruta entre ${origin?.city} y ${destination?.city}` : 'Mapa de Sudamérica, sin una ruta elegida'}
        />

        <section aria-label="Resultado" className="carta-resultado" aria-busy={stale || (key !== null && !shown && !failed)}>
          {failed && (
            <p role="alert" className="text-base text-gray-900">
              {error.text}{' '}
              <button type="button" onClick={() => { setError(null); setAttempt((n) => n + 1); }} className={cx(btn.ghost, '!px-1')}>Reintentar</button>
            </p>
          )}
          {!failed && !shown && <p className="text-base text-gray-700">{key ? 'Calculando la huella.' : 'Aquí verás la huella del vuelo y cuánto cuesta compensarla.'}</p>}
          {shown && (
            <>
              <dl data-stale={stale || undefined}>
                <div>
                  <dt>Huella del vuelo</dt>
                  <dd className="carta-grande"><Rolling value={fmtKgAuto(shown.emissions.kgCO2e)} /> CO₂e</dd>
                </div>
                {price > 0 && (
                  <div>
                    <dt>Compensarla cuesta desde</dt>
                    <dd className="carta-grande"><Rolling value={fmtCLP(price)} /></dd>
                  </div>
                )}
                {shown.emissions.withoutRf && (
                  <div>
                    <dt>Sin forzamiento radiativo (GHG Protocol)</dt>
                    <dd>{fmtKgAuto(shown.emissions.withoutRf.kgCO2e)}</dd>
                  </div>
                )}
                {shown.equivalencies?.trees > 0 && (
                  <div>
                    <dt>Árboles urbanos que lo captan en un año (US EPA)</dt>
                    <dd>{fmtInt(shown.equivalencies.trees)}</dd>
                  </div>
                )}
              </dl>
              <div className="flex flex-wrap items-center gap-3">
                <Link to={tab('proyectos')} className={btn.primary}>Elegir proyecto</Link>
                <button type="button" className={btn.secondary} onClick={startOver}>Calcular otro vuelo</button>
                <p className="text-sm text-gray-600">
                  {price > 0 && `El precio final depende del proyecto que elijas para estas ${fmtNum(shown.emissions.tonCO2e, 2)} t. `}
                  <Link to="/metodologia" className="font-semibold text-brand-700 underline underline-offset-4">Cómo lo calculamos</Link>
                </p>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
};

export default CalculatorView;
