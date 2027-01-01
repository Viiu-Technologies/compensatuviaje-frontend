import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaGlobeAmericas } from 'react-icons/fa';
import { getEmissionDebt, getPublicLegalStatus, type EmissionDebt, type PublicLegalStatus } from '../../services/ordersService';
import { getProjects, type Project } from '../../services/projectsService';
import { Badge, btn, Card, cx, EmptyState, ErrorState, fmtCLP, fmtInt, inputCls, labelCls, Progress, projectTypeLabel, Skeleton, unitFor } from '../../ui';
import CheckoutDialog from '../CheckoutDialog';
import { availableTonsOf, suggestedTons } from '../checkoutTons';
import { useViewHeader } from '../../../../shared/components/panel/viewHeader';
import { FilterChips, plural, tab, tco2 } from '../viewKit';

const MIN_FOR_SEARCH = 4;
const typeOf = (p: Project) => p.projectType || p.type;
const place = (p: Project) => [p.location !== p.country ? p.location : null, p.country].filter(Boolean).join(', ');

const ProjectRow: React.FC<{
  project: Project;
  debt: EmissionDebt | null;
  salesOpen: boolean;
  onBuy: () => void;
}> = ({ project: p, debt, salesOpen, onBuy }) => {
  const canBuy = p.status === 'active' && p.pricePerTonCLP > 0 && !p.isSoldOut;
  const pending = debt?.tonsPending ?? 0;
  const tons = suggestedTons(p, debt);
  const showTotal = canBuy && pending > 0 && tons > 0;
  const photo = p.photos[0];
  const sold = p.progress ?? 0;
  const closed = p.isSoldOut ? 'Agotado este mes' : p.status === 'completed' ? 'Completado' : p.status === 'pending' ? 'Próximamente' : 'Sin precio publicado';

  return (
    <li
      className="ctv-move flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white md:flex-row"
      style={{ '--ctv-name': `b2b-proyecto-${p.id}` } as React.CSSProperties}
    >
      {photo && (
        <img
          src={photo.thumbnailUrl || photo.url}
          alt={`Foto de ${p.name}`}
          width={480}
          height={320}
          loading="lazy"
          decoding="async"
          className="h-44 w-full object-cover md:h-auto md:w-56"
        />
      )}
      <div className="min-w-0 flex-1 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h3 className="m-0 text-lg font-semibold leading-snug text-gray-900">{p.name}</h3>
          {!canBuy && <Badge tone={p.status === 'completed' ? 'neutral' : 'warning'}>{closed}</Badge>}
        </div>
        <p className="m-0 mt-1 text-sm text-gray-600">{[projectTypeLabel(typeOf(p)), place(p)].filter(Boolean).join(', ')}</p>
        {p.description && <p className="m-0 mt-3 line-clamp-2 max-w-[65ch] text-sm text-gray-700">{p.description}</p>}
        <p className="m-0 mt-4 text-sm text-gray-700 tabular-nums">
          Quedan {fmtInt(p.availableUnits)} {unitFor(p.availableUnits, p.impact_unit || 'unidades')} este mes
          {p.carbon_capture_per_unit && p.availableUnits ? `, equivalentes a ${tco2(availableTonsOf(p))}` : ''}
        </p>
        {sold > 0 && (
          <div className="mt-2 flex max-w-sm items-center gap-3">
            <Progress value={sold} label="Cupo del mes vendido" className="flex-1" />
            <span className="text-sm text-gray-600 tabular-nums">{fmtInt(sold)}&nbsp;% vendido</span>
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-end justify-between gap-4 border-t border-gray-200 p-5 md:w-64 md:flex-col md:items-stretch md:justify-center md:border-l md:border-t-0 sm:p-6">
        {p.pricePerTonCLP > 0 && (
          <div>
            <p className="m-0 font-display text-2xl font-semibold leading-tight text-gray-900 tabular-nums">{fmtCLP(showTotal ? Math.round(tons * p.pricePerTonCLP) : p.pricePerTonCLP)}</p>
            <p className="m-0 mt-1 text-sm text-gray-600 tabular-nums">
              {showTotal ? <>por {tco2(tons)}<br />{fmtCLP(p.pricePerTonCLP)} por tonelada</> : 'por tonelada'}
            </p>
          </div>
        )}
        {canBuy && salesOpen && (
          <button type="button" onClick={onBuy} className={btn.primary}>
            Compensar<span className="sr-only"> con {p.name}</span>
          </button>
        )}
      </div>
    </li>
  );
};

const ProjectsView: React.FC<{ onNavigateToOrders?: () => void }> = ({ onNavigateToOrders }) => {
  const [search, setSearch] = useState('');
  const [type, setType] = useState('all');
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [debt, setDebt] = useState<EmissionDebt | null>(null);
  const [legal, setLegal] = useState<PublicLegalStatus | null>(null);
  // Al cerrar, el diálogo sigue montado para devolver el foco; `turn` lo reinicia en cada compra.
  const [checkout, setCheckout] = useState<{ project: Project; open: boolean; turn: number } | null>(null);
  const closeCheckout = () => setCheckout((c) => c && { ...c, open: false });
  const answerRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const [list, legalStatus, emissionDebt] = await Promise.all([
        getProjects(),
        getPublicLegalStatus().catch(() => null),
        getEmissionDebt().catch(() => null),
      ]);
      setProjects(list);
      setLegal(legalStatus);
      setDebt(emissionDebt);
    } catch {
      setProjects([]);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const pending = debt?.tonsPending ?? 0;
  const header = useMemo(
    () => (pending > 0
      ? {
          condensed: {
            anchorRef: answerRef,
            summary: `${tco2(pending)} por compensar`,
            action: <Link to={tab('ordenes')} className={cx(btn.secondary, 'whitespace-nowrap')}>Ver órdenes</Link>,
          },
        }
      : null),
    [pending],
  );
  useViewHeader(header);

  const types = useMemo(() => {
    const present = Array.from(new Set(projects.map(typeOf).filter(Boolean))) as string[];
    return present.sort((a, b) => projectTypeLabel(a).localeCompare(projectTypeLabel(b), 'es'));
  }, [projects]);

  if (loading) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <p className="sr-only" role="status">Cargando los proyectos</p>
        <Skeleton className="h-20 max-w-lg" />
        <Skeleton className="h-52" />
        <Skeleton className="h-52" />
      </div>
    );
  }
  if (failed) return <ErrorState title="No pudimos cargar los proyectos" onRetry={load} />;

  const q = search.trim().toLowerCase();
  const visible = projects.filter(
    (p) => (!q || [p.name, p.location, p.country].some((t) => t.toLowerCase().includes(q))) && (type === 'all' || typeOf(p) === type),
  );

  return (
    <div className="flex flex-col gap-6">
      <div ref={answerRef}>
        {pending > 0 ? (
          <>
            <h2 className="m-0 font-display text-3xl font-semibold leading-tight text-gray-900 tabular-nums sm:text-4xl">{tco2(pending)} por compensar</h2>
            <p className="m-0 mt-2 max-w-[60ch] text-base text-gray-600">
              El precio de cada proyecto ya está calculado para esa cantidad, o para lo que le queda disponible este mes.
            </p>
          </>
        ) : (
          <>
            <h2 className="m-0 text-2xl font-semibold leading-tight text-gray-900">
              {debt && debt.totalEmitted > 0 ? 'Toda la huella registrada está compensada' : 'Proyectos para compensar'}
            </h2>
            {debt && debt.totalEmitted === 0 && (
              <p className="m-0 mt-2 max-w-[60ch] text-base text-gray-600">
                Si subes tus vuelos, calculamos cuánto cuesta compensarlos en cada proyecto.{' '}
                <Link to={tab('manifiestos')} className="font-semibold text-brand-700 underline underline-offset-4">Subir planilla</Link>
              </p>
            )}
          </>
        )}
      </div>

      {legal && !legal.checkoutAllowed && (
        <p role="status" className="m-0 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>Las compras de empresas están en pausa</strong> mientras completamos la habilitación comercial. Puedes revisar los proyectos y calcular tus emisiones.
        </p>
      )}

      {projects.length > 1 && (
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="m-0 text-base font-semibold text-gray-900" aria-live="polite">{plural(visible.length, 'proyecto', 'proyectos')}</h2>
          <div className="flex flex-wrap items-end gap-4">
            {types.length > 1 && (
              <FilterChips
                label="Filtrar por tipo de proyecto"
                value={type}
                onChange={setType}
                options={[{ id: 'all', label: 'Todos' }, ...types.map((t) => ({ id: t, label: projectTypeLabel(t) }))]}
              />
            )}
            {projects.length >= MIN_FOR_SEARCH && (
              <div className="w-full sm:w-64">
                <label htmlFor="p-search" className={labelCls}>Nombre o lugar</label>
                <input id="p-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} className={inputCls} />
              </div>
            )}
          </div>
        </div>
      )}

      {visible.length === 0 ? (
        <Card>
          <EmptyState
            icon={FaGlobeAmericas}
            title={projects.length === 0 ? 'Aún no hay proyectos disponibles' : 'Ningún proyecto coincide con tu búsqueda'}
            text={projects.length === 0 ? 'Estamos verificando nuevos proyectos.' : undefined}
            action={projects.length > 0 ? (
              <button type="button" className={btn.secondary} onClick={() => { setSearch(''); setType('all'); }}>Quitar filtros</button>
            ) : undefined}
          />
        </Card>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-4 p-0">
          {visible.map((p) => (
            <ProjectRow key={p.id} project={p} debt={debt} salesOpen={legal?.checkoutAllowed !== false} onBuy={() => setCheckout((c) => ({ project: p, open: true, turn: (c?.turn ?? 0) + 1 }))} />
          ))}
        </ul>
      )}

      {checkout && (
        <CheckoutDialog
          key={checkout.turn}
          open={checkout.open}
          project={checkout.project}
          debt={debt}
          onClose={closeCheckout}
          onSuccess={() => {
            closeCheckout();
            onNavigateToOrders?.();
          }}
        />
      )}
    </div>
  );
};

export default ProjectsView;
