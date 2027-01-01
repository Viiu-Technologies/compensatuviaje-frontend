import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaCheck } from 'react-icons/fa';
import type { Airport } from '../../services/airportService';
import calculatorService, { CABIN_LABELS, type CabinClass, type CalculationResponse } from '../../services/calculatorService';
import { btn, Card, cx, fmtCLP, fmtInt, fmtKgAuto, fmtNum, labelCls } from '../../ui';
import AirportField from '../calculator/AirportField';
import RoutePreview from '../calculator/RoutePreview';
import { ErrorNote, plural, tab } from '../viewKit';

const STEPS = ['Ruta', 'Viaje', 'Resultado'];
const CABINS: CabinClass[] = ['economy', 'business', 'first'];
const MAX_PASSENGERS = 9;

/** Opción de un grupo: todo el recuadro es el área de toque. */
const Option: React.FC<{ name: string; checked: boolean; onSelect: () => void; children: React.ReactNode }> = ({ name, checked, onSelect, children }) => (
  <label
    className={cx(
      'flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-4 text-base font-medium transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-700',
      checked ? 'border-brand-900 bg-gray-100 text-gray-900' : 'border-gray-400 bg-white text-gray-700 hover:bg-gray-50',
    )}
  >
    <input type="radio" name={name} checked={checked} onChange={onSelect} className="size-4 flex-shrink-0 accent-brand-900 outline-none" />
    {children}
  </label>
);

const CalculatorView: React.FC<{ onNavigate?: (tab: string) => void }> = () => {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<'next' | 'back'>('next');
  const [origin, setOrigin] = useState<Airport | null>(null);
  const [destination, setDestination] = useState<Airport | null>(null);
  const [cabin, setCabin] = useState<CabinClass>('economy');
  const [passengers, setPassengers] = useState(1);
  const [roundTrip, setRoundTrip] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [result, setResult] = useState<CalculationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (moved.current) heading.current?.focus();
  }, [step]);

  const goTo = (next: number) => {
    moved.current = true;
    setDirection(next > step ? 'next' : 'back');
    setError(null);
    setStep(next);
  };

  const calculate = async () => {
    if (!origin || !destination) return;
    setError(null);
    setCalculating(true);
    try {
      const r = await calculatorService.calculateEmissions({
        origin: origin.code,
        destination: destination.code,
        cabinCode: cabin,
        passengers,
        roundTrip,
      });
      if (r.status !== 'success') throw new Error(r.message || 'No pudimos calcular las emisiones.');
      setResult(r);
      goTo(2);
    } catch (err: any) {
      setError(err?.message || 'No pudimos conectar con el servidor.');
    } finally {
      setCalculating(false);
    }
  };

  const startOver = () => {
    setOrigin(null);
    setDestination(null);
    setCabin('economy');
    setPassengers(1);
    setRoundTrip(false);
    setResult(null);
    goTo(0);
  };

  const ready = Boolean(origin && destination);
  const title = 'm-0 text-2xl font-semibold leading-tight text-gray-900 outline-none!';
  const stepButton = 'inline-flex size-12 cursor-pointer items-center justify-center rounded-lg border border-gray-500 bg-white text-xl text-brand-900 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-not-allowed disabled:opacity-50';

  return (
    <div className="flex flex-col gap-6">
      <ol className="m-0 flex list-none gap-2 p-0" aria-label="Pasos de la calculadora">
        {STEPS.map((name, i) => {
          const canGo = i < step && !calculating;
          const inner = (
            <>
              <span className={cx('block h-1 rounded-sm', i <= step ? 'bg-brand-900' : 'bg-gray-300')} aria-hidden="true" />
              <span className={cx('mt-2 flex items-center gap-2 text-sm', i === step ? 'font-semibold text-gray-900' : 'text-gray-600')}>
                {i < step && <FaCheck className="h-3 w-3" aria-hidden="true" />}
                {name}
              </span>
            </>
          );
          return (
            <li key={name} className="flex-1" aria-current={i === step ? 'step' : undefined}>
              {canGo ? (
                <button type="button" onClick={() => goTo(i)} className="flex min-h-11 w-full cursor-pointer flex-col items-stretch justify-start border-0 bg-transparent p-0 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-700">
                  {inner}
                </button>
              ) : (
                <div className="min-h-11">{inner}</div>
              )}
            </li>
          );
        })}
      </ol>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* overflow-x-clip: el paso entra desde el costado sin crear scroll lateral. */}
        <div className="min-w-0 max-sm:overflow-x-clip lg:col-span-7">
          <Card key={step} className={cx('p-5 sm:p-8', moved.current && (direction === 'next' ? 'ctv-step-next' : 'ctv-step-back'))}>
            {step === 0 && (
              <form onSubmit={(e) => { e.preventDefault(); if (ready) goTo(1); }} className="flex flex-col gap-5">
                <div>
                  <h2 ref={heading} tabIndex={-1} className={title}>¿Qué vuelo quieres calcular?</h2>
                  <p className="m-0 mt-2 text-base text-gray-600">Para muchos vuelos, conviene <Link to={tab('manifiestos')} className="font-semibold text-brand-700 underline underline-offset-4">subir una planilla</Link>.</p>
                </div>
                <AirportField label="Origen" value={origin} onChange={setOrigin} />
                <AirportField label="Destino" value={destination} onChange={setDestination} />
                <button type="submit" disabled={!ready} className={cx(btn.primary, 'self-start')}>Continuar</button>
              </form>
            )}

            {step === 1 && (
              <form onSubmit={(e) => { e.preventDefault(); calculate(); }} className="flex flex-col gap-6" aria-busy={calculating}>
                <h2 ref={heading} tabIndex={-1} className={title}>¿Cómo es el viaje?</h2>
                <fieldset className="m-0 border-0 p-0">
                  <legend className={labelCls}>Clase</legend>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {CABINS.map((c) => <Option key={c} name="cabin" checked={cabin === c} onSelect={() => setCabin(c)}>{CABIN_LABELS[c]}</Option>)}
                  </div>
                </fieldset>
                <fieldset className="m-0 border-0 p-0">
                  <legend className={labelCls}>Tramos</legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Option name="trip" checked={!roundTrip} onSelect={() => setRoundTrip(false)}>Solo ida</Option>
                    <Option name="trip" checked={roundTrip} onSelect={() => setRoundTrip(true)}>Ida y vuelta</Option>
                  </div>
                </fieldset>
                <div role="group" aria-labelledby="calc-pax">
                  <p id="calc-pax" className={cx(labelCls, 'mt-0')}>Pasajeros</p>
                  <div className="flex items-center gap-4">
                    <button type="button" className={stepButton} aria-label="Quitar un pasajero" disabled={passengers <= 1} onClick={() => setPassengers((n) => n - 1)}>−</button>
                    <output aria-live="polite" className="w-6 text-center font-display text-2xl font-semibold text-gray-900 tabular-nums">{passengers}</output>
                    <button type="button" className={stepButton} aria-label="Agregar un pasajero" disabled={passengers >= MAX_PASSENGERS} onClick={() => setPassengers((n) => n + 1)}>+</button>
                  </div>
                </div>
                {error && <ErrorNote>{error}</ErrorNote>}
                <div className="flex flex-wrap gap-3">
                  <button type="submit" disabled={calculating} className={btn.primary}>{calculating ? 'Calculando' : 'Calcular emisiones'}</button>
                  <button type="button" disabled={calculating} className={btn.ghost} onClick={() => goTo(0)}>Volver</button>
                </div>
              </form>
            )}

            {step === 2 && result && (
              <div>
                <h2 ref={heading} tabIndex={-1} className={cx(title, 'tabular-nums')}>
                  <span className="block font-display text-4xl sm:text-5xl">{fmtKgAuto(result.emissions.kgCO2e)}</span>{' '}
                  <span className="mt-1 block text-xl">de CO₂e</span>
                </h2>
                <p className="m-0 mt-3 text-base text-gray-600">
                  {CABIN_LABELS[cabin]}, {plural(result.emissions.passengers, 'pasajero', 'pasajeros')}, {result.meta?.tripType === 'round_trip' ? 'ida y vuelta' : 'solo ida'}, {fmtInt(result.meta?.distanceKmTotal)} km en total.
                </p>
                <dl className="m-0 mt-6 divide-y divide-gray-200 border-y border-gray-200 text-sm tabular-nums">
                  {result.pricing?.totalPriceCLP > 0 && (
                    <div className="flex items-baseline justify-between gap-6 py-3.5">
                      <dt className="text-gray-600">Compensarlo cuesta cerca de</dt>
                      <dd className="m-0 text-right text-xl font-semibold text-gray-900">{fmtCLP(result.pricing.totalPriceCLP)}</dd>
                    </div>
                  )}
                  {result.emissions.withoutRf && (
                    <div className="flex items-baseline justify-between gap-6 py-3.5">
                      <dt className="text-gray-600">Sin forzamiento radiativo (línea base GHG Protocol)</dt>
                      <dd className="m-0 flex-shrink-0 font-medium text-gray-900">{fmtKgAuto(result.emissions.withoutRf.kgCO2e)}</dd>
                    </div>
                  )}
                  {result.equivalencies?.trees > 0 && (
                    <div className="flex items-baseline justify-between gap-6 py-3.5">
                      <dt className="text-gray-600">Árboles urbanos que capturan eso en un año (US EPA)</dt>
                      <dd className="m-0 flex-shrink-0 font-medium text-gray-900">{fmtInt(result.equivalencies.trees)}</dd>
                    </div>
                  )}
                </dl>
                <p className="m-0 mt-4 text-sm text-gray-600">
                  El precio final depende del proyecto que elijas para estas {fmtNum(result.emissions.tonCO2e, 2)} t.{' '}
                  <Link to="/metodologia" className="font-semibold text-brand-700 underline underline-offset-4">Cómo lo calculamos</Link>
                </p>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <Link to={tab('proyectos')} className={btn.primary}>Elegir proyecto</Link>
                  <button type="button" className={btn.secondary} onClick={startOver}>Calcular otro vuelo</button>
                </div>
              </div>
            )}
          </Card>
        </div>
        <div className="lg:col-span-5"><RoutePreview origin={origin} destination={destination} /></div>
      </div>
    </div>
  );
};

export default CalculatorView;
