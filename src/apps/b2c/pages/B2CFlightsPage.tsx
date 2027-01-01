import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FaPlane, FaCheckCircle, FaClock, FaPlus, FaTrashAlt, FaCertificate, FaCar } from 'react-icons/fa';
import B2CLayout from '../components/B2CLayout';
import Reveal from '../../../shared/components/panel/Reveal';
import { withPanelTransition } from '../../../shared/components/panel/viewTransition';
import RouteMap from '../../../shared/components/map/RouteMap';
import b2cApi, { type B2CCalculation } from '../services/b2cApi';
import { useAirports } from '../services/airports';
import { groupByMonth, groupRoutes, mapRoutes } from '../utils/tripRoutes';
import { getErrorMessage } from '../../../shared/utils/errorHandler';
import {
  Badge, Dialog, EmptyState, ErrorState, Skeleton, btn, cx, fmtDate, fmtInt, fmtKgAuto, fmtNum,
} from '../ui';
import { isGroundTrip, tripModeIcon, tripModeLabel } from '../utils/tripMode';
import './B2CFlightsPage.css';

type TripFilter = 'all' | 'flight' | 'ground';
const FILTERS: { value: TripFilter; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'flight', label: 'Vuelos' },
  { value: 'ground', label: 'Terrestres' },
];

/** Rutas a la vista junto al mapa; el resto se abre con un botón. */
const ROUTES_SHOWN = 5;

const CABIN: Record<string, string> = {
  economy: 'Económica',
  premium_economy: 'Premium económica',
  premium: 'Premium económica',
  business: 'Business',
  first: 'Primera',
};

/** Límite de viajes por pago: los ids van en la URL de Proyectos. */
const MAX_SELECTED = 50;

const B2CFlightsPage: React.FC = () => {
  const [flights, setFlights] = useState<B2CCalculation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const navigate = useNavigate();
  // CTV-61: el filtro va en la URL para poder volver a "Terrestres" desde el resultado del pago.
  const [searchParams, setSearchParams] = useSearchParams();
  const rawFilter = searchParams.get('type');
  const urlFilter: TripFilter = rawFilter === 'flight' || rawFilter === 'ground' ? rawFilter : 'all';
  // El router aplica la URL en diferido; el estado local cambia dentro de la transición.
  const [filter, setFilterState] = useState<TripFilter>(urlFilter);
  useEffect(() => setFilterState(urlFilter), [urlFilter]);
  const setFilter = (next: TripFilter) => {
    setFilterState(next);
    const params = new URLSearchParams(searchParams);
    if (next === 'all') params.delete('type');
    else params.set('type', next);
    setSearchParams(params, { replace: true });
  };

  const [routeId, setRouteId] = useState<string | null>(null);
  const [allRoutes, setAllRoutes] = useState(false);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [flightToDelete, setFlightToDelete] = useState<B2CCalculation | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  // Orden 9: varios viajes pendientes en un solo pago. Un trayecto corto suele
  // costar menos que el mínimo de Webpay ($50) y no se podía compensar solo.
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const toggleSelected = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else if (next.size < MAX_SELECTED) next.add(id);
      return next;
    });
  };

  useEffect(() => {
    const fetchFlights = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await b2cApi.getCalculations();
        setFlights(data.calculations || []);
      } catch (err: any) {
        console.error('Error fetching flights:', err);
        setError(getErrorMessage(err, 'No pudimos cargar tus viajes. Vuelve a intentarlo en unos momentos.'));
      } finally {
        setLoading(false);
      }
    };
    fetchFlights();
  }, [reloadKey]);

  const handleCompensate = (flight: B2CCalculation) => {
    // Un viaje terrestre ya tiene su huella calculada: va directo a elegir
    // proyecto. Antes se mandaba a la calculadora de vuelos con origin=GND.
    if (isGroundTrip(flight)) {
      navigate(`/b2c/projects?calcId=${encodeURIComponent(flight.id)}&kg=${flight.co2Kg}`);
      return;
    }
    // Pasar los datos del vuelo a la calculadora a través de query params
    const params = new URLSearchParams({
      origin: flight.originAirport,
      destination: flight.destinationAirport,
      cabin: flight.serviceClass || 'economy',
      passengers: String(flight.passengers || 1),
      roundTrip: String(flight.roundTrip || false),
      calculationId: flight.id,
    });
    navigate(`/b2c/calculator?${params.toString()}`);
  };

  const handleConfirmDelete = async () => {
    if (!flightToDelete) return;
    try {
      setDeletingId(flightToDelete.id);
      await b2cApi.deleteCalculation(flightToDelete.id);
      setFlights((prev) => prev.filter((f) => f.id !== flightToDelete.id));
      setSelected((prev) => {
        if (!prev.has(flightToDelete.id)) return prev;
        const next = new Set(prev);
        next.delete(flightToDelete.id);
        return next;
      });
      setFlightToDelete(null);
    } catch (err: any) {
      console.error('Error deleting flight:', err);
      setDeleteError(err.message || 'No se pudo eliminar el viaje');
    } finally {
      setDeletingId(null);
    }
  };

  const closeDelete = () => {
    setFlightToDelete(null);
    setDeleteError(null);
  };

  const codes = useMemo(
    () => flights.filter((f) => !isGroundTrip(f)).flatMap((f) => [f.originAirport, f.destinationAirport]).filter(Boolean),
    [flights],
  );
  const { airports, ready: airportsReady } = useAirports(codes);
  const city = (code: string) => airports[code]?.city || code;
  /** "Santiago a Lima" para vuelos; "Bus" (o el medio que sea) para terrestres. */
  const tripTitle = (t: B2CCalculation) =>
    isGroundTrip(t) ? tripModeLabel(t.transportMode) : `${city(t.originAirport)} a ${city(t.destinationAirport)}`;

  const routes = useMemo(() => groupRoutes(flights), [flights]);
  const drawn = useMemo(() => mapRoutes(routes, airports), [routes, airports]);
  const route = routes.find((r) => r.id === routeId) ?? null;
  const shownRoutes = allRoutes ? routes : routes.slice(0, ROUTES_SHOWN);

  const visible = (route ? route.trips : flights)
    .filter((f) => filter === 'all' || (filter === 'ground') === isGroundTrip(f));
  const months = groupByMonth(visible);
  const pending = flights.filter((f) => !f.isCompensated);
  const pendingKg = pending.reduce((sum, f) => sum + (Number(f.co2Kg) || 0), 0);
  const compensatedKg = flights.filter((f) => f.isCompensated).reduce((sum, f) => sum + (Number(f.co2Kg) || 0), 0);
  const groundCount = flights.filter(isGroundTrip).length;
  const selectedTrips = flights.filter((f) => selected.has(f.id) && !f.isCompensated);
  const selectedKg = selectedTrips.reduce((sum, f) => sum + (Number(f.co2Kg) || 0), 0);

  /** Elige una ruta en el mapa y en la lista; tocarla de nuevo vuelve a todas. */
  const chooseRoute = (id: string | null) => {
    withPanelTransition(() => {
      setRouteId((prev) => (prev === id ? null : id));
      if (filter === 'ground') setFilter('all');
    });
  };

  /** Un viaje sigue su camino habitual; varios van juntos a un solo pago. */
  const compensate = (trips: B2CCalculation[]) => {
    const batch = trips.slice(0, MAX_SELECTED);
    if (batch.length === 0) return;
    if (batch.length === 1) {
      handleCompensate(batch[0]);
      return;
    }
    const ids = batch.map((f) => f.id).join(',');
    const kg = batch.reduce((sum, f) => sum + (Number(f.co2Kg) || 0), 0);
    navigate(`/b2c/projects?calcIds=${encodeURIComponent(ids)}&kg=${Number(kg.toFixed(4))}`);
  };

  const layout = (content: React.ReactNode) => (
    <B2CLayout title="Mis viajes">
      {content}
    </B2CLayout>
  );

  if (loading) {
    return layout(
      <div className="space-y-6" aria-busy="true">
        <p className="sr-only" role="status">Cargando tus viajes</p>
        <Skeleton className="h-16" />
        <Skeleton className="h-80" />
      </div>,
    );
  }

  // Antes el error se guardaba pero no se mostraba: la página decía
  // "Aún no tienes vuelos registrados" aunque el problema fuera de conexión.
  if (error) {
    return layout(<ErrorState title="No pudimos cargar tus viajes" text={error} onRetry={() => setReloadKey((k) => k + 1)} />);
  }

  if (flights.length === 0) {
    return layout(
      <EmptyState
        icon={FaPlane}
        image="/clips/bienvenida.webp"
        title="Aún no tienes viajes registrados"
        text="Calcula la huella de tu próximo viaje y aquí verás su ruta en el mapa, lista para compensar."
        action={
          <div className="flex flex-wrap gap-3">
            <Link to="/b2c/calculator" className={btn.primary}>Calcular mi primer vuelo</Link>
            <Link to="/b2c/calculator?mode=ground" className={btn.secondary}>Registrar trayecto</Link>
          </div>
        }
      />,
    );
  }

  return layout(
    <div className="flex flex-col gap-10 lg:gap-14">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="viajes-title">
            {pending.length > 0
              ? `Te faltan ${fmtKgAuto(pendingKg)} por compensar`
              : 'Todos tus viajes están compensados'}
          </h2>
          <p className="m-0 mt-2 text-base text-gray-600 tabular-nums">
            {pending.length > 0 && `${fmtInt(pending.length)} de ${fmtInt(flights.length)} viajes están pendientes. `}
            {compensatedKg > 0 && `Ya compensaste ${fmtKgAuto(compensatedKg)} de CO₂e.`}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 shrink-0">
          <Link to="/b2c/calculator" className={btn.primary}>
            <FaPlus aria-hidden="true" /> Calcular un vuelo
          </Link>
          <Link to="/b2c/calculator?mode=ground" className={btn.secondary}>
            <FaCar aria-hidden="true" /> Registrar trayecto
          </Link>
        </div>
      </div>

      {routes.length > 0 && (
        <section className="viajes-rutas" aria-labelledby="viajes-rutas-titulo">
          <div>
            <RouteMap
              routes={drawn}
              selectedId={route?.id}
              onSelect={chooseRoute}
              label={route
                ? `Mapa de la ruta ${city(route.from)} a ${city(route.to)}`
                : `Mapa con ${fmtInt(drawn.length)} ${drawn.length === 1 ? 'ruta' : 'rutas'} de tus vuelos`}
              className="viajes-mapa"
            />
            <p className="viajes-leyenda" aria-hidden="true">
              <span data-tone="done">Compensada</span>
              <span data-tone="pending">Por compensar</span>
            </p>
          </div>

          <div className="min-w-0">
            <h3 id="viajes-rutas-titulo" className="m-0 text-lg font-semibold text-gray-900">Tus rutas</h3>
            <ul className="viajes-lista-rutas">
              {shownRoutes.map((r) => {
                const open = r.id === route?.id;
                return (
                  <li key={r.id} data-open={open || undefined}>
                    <button type="button" aria-pressed={open} onClick={() => chooseRoute(r.id)}>
                      <span className="viajes-trazo" data-tone={r.pending.length ? 'pending' : 'done'} aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-gray-900">{city(r.from)} – {city(r.to)}</span>
                        <span className="block text-sm text-gray-600 tabular-nums">
                          {fmtInt(r.trips.length)} {r.trips.length === 1 ? 'viaje' : 'viajes'},{' '}
                          {r.pending.length ? `${fmtKgAuto(r.pendingKg)} por compensar` : 'compensada'}
                        </span>
                      </span>
                    </button>
                    {open && r.pending.length > 0 && (
                      <button type="button" className={cx(btn.primary, 'w-full mb-4')} onClick={() => compensate(r.pending)}>
                        {r.pending.length === 1
                          ? 'Compensar este viaje'
                          : `Compensar ${fmtInt(Math.min(r.pending.length, MAX_SELECTED))} viajes juntos`}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="flex flex-wrap gap-x-5">
              {route && (
                <button type="button" className="viajes-enlace" onClick={() => chooseRoute(null)}>Ver todas en el mapa</button>
              )}
              {routes.length > ROUTES_SHOWN && (
                <button type="button" className="viajes-enlace" aria-expanded={allRoutes} onClick={() => setAllRoutes((v) => !v)}>
                  {allRoutes ? 'Mostrar menos' : `Mostrar las ${fmtInt(routes.length)} rutas`}
                </button>
              )}
            </div>
            {airportsReady && drawn.length < routes.length && (
              <p className="m-0 mt-2 text-sm text-gray-600">
                No pudimos ubicar {drawn.length === 0 ? 'tus rutas' : 'algunas rutas'} en el mapa. Tus viajes están completos en el historial.
              </p>
            )}
            {groundCount > 0 && (
              <p className="m-0 mt-2 text-sm text-gray-600">
                {groundCount === 1 ? 'Tu viaje terrestre aparece' : `Tus ${fmtInt(groundCount)} viajes terrestres aparecen`} solo en el historial.
              </p>
            )}
          </div>
        </section>
      )}

      <section aria-labelledby="viajes-historial-titulo">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 id="viajes-historial-titulo" className="m-0 text-xl font-semibold text-gray-900">
              {route ? `${city(route.from)} – ${city(route.to)}` : 'Historial'}
            </h3>
            {visible.filter((f) => !f.isCompensated).length > 1 && (
              <p className="m-0 mt-1 text-sm text-gray-600">Marca varios pendientes para compensarlos en un solo pago.</p>
            )}
          </div>
          <div className="inline-flex self-start rounded-lg border border-gray-300 bg-white p-0.5" role="group" aria-label="Filtrar por tipo de viaje">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                aria-pressed={filter === f.value}
                onClick={() => withPanelTransition(() => { setFilter(f.value); setRouteId(null); })}
                className={cx(
                  'min-h-11 sm:min-h-9 rounded-md border-0 px-3 text-sm font-medium cursor-pointer',
                  filter === f.value ? 'bg-brand-900 text-white' : 'bg-transparent text-gray-700 hover:bg-gray-100',
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {visible.length === 0 ? (
          <EmptyState
            icon={filter === 'ground' ? tripModeIcon('car') : FaPlane}
            title={filter === 'ground' ? 'No tienes viajes terrestres' : 'No tienes vuelos'}
            text={filter === 'ground'
              ? 'Los trayectos en auto, bus o metro se registran solos con la app móvil, o puedes agregarlos a mano.'
              : 'Calcula la huella de tu próximo vuelo y compénsala con un proyecto verificado.'}
            action={filter === 'ground'
              ? <Link to="/b2c/calculator?mode=ground" className={btn.primary}><FaPlus aria-hidden="true" /> Registrar un trayecto</Link>
              : undefined}
          />
        ) : months.map((month) => (
          <div key={month.id} className="viajes-mes">
            <h4>{month.label}</h4>
            <Reveal as="ul" className="viajes-lista" stagger>
              {month.trips.map((flight) => {
                const ground = isGroundTrip(flight);
                const Icon = tripModeIcon(flight.transportMode, ground);
                const details = [
                  fmtDate(flight.date),
                  flight.distanceKm ? `${ground ? fmtNum(flight.distanceKm, 1) : fmtInt(flight.distanceKm)} km` : null,
                  !ground && flight.serviceClass ? CABIN[flight.serviceClass] ?? flight.serviceClass : null,
                  !ground && flight.passengers > 1 ? `${fmtInt(flight.passengers)} pasajeros` : null,
                  !ground && flight.roundTrip ? 'ida y vuelta' : null,
                  ground ? 'terrestre' : null,
                ].filter(Boolean).join(' · ');
                const title = tripTitle(flight);
                return (
                  <li
                    key={flight.id}
                    className="viajes-viaje ctv-move"
                    data-selected={selected.has(flight.id) || undefined}
                    style={{ '--ctv-name': `viaje-${flight.id}` } as React.CSSProperties}
                  >
                    {flight.isCompensated ? (
                      <span className="viajes-icono" data-tone="done"><Icon aria-hidden="true" /></span>
                    ) : (
                      <label className="viajes-icono" data-tone="pending">
                        <input
                          type="checkbox"
                          checked={selected.has(flight.id)}
                          onChange={() => toggleSelected(flight.id)}
                          disabled={!selected.has(flight.id) && selected.size >= MAX_SELECTED}
                          className="w-5 h-5 accent-brand-900 cursor-pointer"
                        />
                        <span className="sr-only">Seleccionar {title} del {fmtDate(flight.date)}</span>
                      </label>
                    )}
                    <div className="viajes-datos">
                      <span className="flex items-center gap-2 text-base font-semibold text-gray-900">
                        {!flight.isCompensated && <Icon className="hidden sm:block shrink-0 text-gray-500" aria-hidden="true" />}
                        {title}
                      </span>
                      <span className="block mt-0.5 text-sm text-gray-600">{details}</span>
                    </div>
                    <div className="viajes-huella">
                      <span className="block text-lg font-semibold text-gray-900 tabular-nums">{fmtKgAuto(flight.co2Kg)}</span>
                      {flight.isCompensated
                        ? <Badge tone="success" icon={FaCheckCircle}>Compensado</Badge>
                        : <Badge tone="warning" icon={FaClock}>Pendiente</Badge>}
                    </div>
                    <div className="viajes-acciones">
                      {flight.isCompensated ? (
                        flight.certificateId && (
                          <Link to="/b2c/certificates" className={cx(btn.secondary, btn.sm)}>
                            <FaCertificate aria-hidden="true" /> Certificado
                          </Link>
                        )
                      ) : (
                        <>
                          <button type="button" onClick={() => handleCompensate(flight)} className={cx(btn.secondary, btn.sm)}>
                            Compensar
                          </button>
                          <button
                            type="button"
                            onClick={() => { setFlightToDelete(flight); setDeleteError(null); }}
                            disabled={deletingId === flight.id}
                            className={cx(btn.icon, 'hover:text-rose-700 hover:border-rose-300')}
                            title={ground ? 'Eliminar viaje' : 'Eliminar vuelo'}
                            aria-label={`Eliminar ${title} del ${fmtDate(flight.date)}`}
                          >
                            <FaTrashAlt aria-hidden="true" />
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </Reveal>
          </div>
        ))}
      </section>

      {selectedTrips.length > 0 && (
        <div
          className="ctv-pop sticky bottom-20 lg:bottom-4 z-10 rounded-xl border border-brand-900 bg-white px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3"
          role="region"
          aria-label="Viajes seleccionados"
        >
          <p className="m-0 flex-1 min-w-0 text-sm text-gray-700" aria-live="polite">
            <b>{fmtInt(selectedTrips.length)} {selectedTrips.length === 1 ? 'viaje' : 'viajes'}</b> ·{' '}
            {selectedKg < 10 ? fmtNum(selectedKg, 2) : fmtInt(selectedKg)} kg CO₂e
            {selectedTrips.length > 1 && <span className="text-gray-500"> · en un solo pago</span>}
          </p>
          <div className="flex gap-2">
            <button type="button" className={cx(btn.secondary, btn.sm)} onClick={() => setSelected(new Set())}>
              Quitar selección
            </button>
            <button type="button" className={cx(btn.primary, btn.sm)} onClick={() => compensate(selectedTrips)}>
              {selectedTrips.length === 1 ? 'Compensar' : 'Compensar juntos'}
            </button>
          </div>
        </div>
      )}

      <Dialog
        open={!!flightToDelete}
        title="¿Eliminar este viaje?"
        onClose={closeDelete}
        busy={!!deletingId}
        footer={
          <>
            <button type="button" className={btn.secondary} onClick={closeDelete} disabled={!!deletingId}>Cancelar</button>
            <button type="button" className={cx(btn.primary, 'bg-rose-700 border-rose-700 hover:bg-rose-800 hover:border-rose-800')} onClick={handleConfirmDelete} disabled={!!deletingId}>
              {deletingId ? 'Eliminando…' : 'Eliminar'}
            </button>
          </>
        }
      >
        {flightToDelete && (
          <>
            <p className="m-0">
              <b>{tripTitle(flightToDelete)}</b> · {fmtKgAuto(flightToDelete.co2Kg)} CO₂e ·{' '}
              {fmtDate(flightToDelete.date)}
            </p>
            <p className="m-0 mt-2 text-gray-500">
              {isGroundTrip(flightToDelete)
                ? 'Se quitará de tu historial y de la app, junto con su recorrido. No se puede deshacer.'
                : 'Se quitará de tu historial y no se puede deshacer.'}
            </p>
            {deleteError && <p className="m-0 mt-3 rounded-lg bg-rose-50 border border-rose-100 px-3 py-2 text-rose-700">{deleteError}</p>}
          </>
        )}
      </Dialog>
    </div>,
  );
};

export default B2CFlightsPage;
