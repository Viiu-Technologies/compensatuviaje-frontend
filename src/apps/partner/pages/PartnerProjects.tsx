import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useViewHeader } from '../../../shared/components/panel/viewHeader';
import { EsgProject, PROJECT_TYPE_LABELS } from '../../../types/partner.types';
import { cycleOf, NEEDS_PARTNER, unitInfo, type ProjectInCycle } from '../ciclo';
import Parcela, { plotData } from '../components/Parcela';
import ProjectPhoto from '../components/ProjectPhoto';
import { nextStepOf } from '../resumen';
import { getProjectEvidence } from '../services/evidenceApi';
import { deleteProject, getPartnerProjects } from '../services/partnerApi';
import { btn, Dialog, ErrorState, fmtInt, H2, inputCls, PageHeader, ProjectStatusBadge, Skeleton } from '../ui';

const STATUS_FILTERS: { value: string; label: string }[] = [
  { value: '', label: 'Todos los estados' },
  { value: 'draft', label: 'Borrador' },
  { value: 'pending_review', label: 'En revisión' },
  { value: 'approved', label: 'Aprobado' },
  { value: 'active', label: 'Activo' },
  { value: 'rejected', label: 'Rechazado' },
  { value: 'paused', label: 'Pausado' },
  { value: 'completed', label: 'Completado' },
];

/** Un proyecto se reconoce por su foto, su nombre y cuánto lleva vendido. */
const ProjectRow: React.FC<{ item: ProjectInCycle; onDelete: (p: EsgProject) => void }> = ({ item, onDelete }) => {
  const { project, cycle } = item;
  const step = nextStepOf(item);
  const unit = unitInfo(project);
  const canDelete = project.status === 'draft';
  const canEdit = ['draft', 'rejected'].includes(project.status);
  const total = project.capacity_total || 0;
  const sold = project.capacity_sold || 0;
  const place = [project.location_region, project.location_country].filter(Boolean).join(', ');
  const url = `/partner/projects/${project.id}`;
  const acts = NEEDS_PARTNER.includes(cycle.stage) && step.to !== url;
  return (
    <li className="grid gap-5 py-7 sm:grid-cols-[11rem_minmax(0,1fr)] lg:grid-cols-[15rem_minmax(0,1fr)_15rem] lg:gap-8">
      <ProjectPhoto item={item} className="aspect-4/3 h-auto w-full max-sm:[&:is(span)]:aspect-auto max-sm:[&:is(span)]:h-16" />
      <div className="min-w-0">
        <h3 className="m-0 text-2xl font-semibold leading-tight text-gray-900 [overflow-wrap:anywhere]">
          <Link to={url} className="text-inherit no-underline underline-offset-4 hover:underline">{project.name}</Link>
        </h3>
        <p className="m-0 mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-base text-gray-600">
          <ProjectStatusBadge status={project.status} />
          {[PROJECT_TYPE_LABELS[project.type] ?? project.type, place].filter(Boolean).join(', ')}
        </p>
        <p className="m-0 mt-3 max-w-[60ch] text-base text-gray-900 [overflow-wrap:anywhere]">{step.text}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {acts && <Link to={step.to} aria-label={`${step.action}: ${project.name}`} className={btn.primary}>{step.action}</Link>}
          <Link to={url} aria-label={`Ver ${project.name}`} className={btn.secondary}>Ver proyecto</Link>
          {canEdit && <Link to={`${url}/edit`} aria-label={`Editar ${project.name}`} className={btn.secondary}>Editar</Link>}
          {canDelete && <button type="button" onClick={() => onDelete(project)} aria-label={`Eliminar ${project.name}`} className={btn.danger}>Eliminar</button>}
        </div>
      </div>
      <div className="max-w-xs min-w-0 sm:col-start-2 lg:col-start-auto">
        {total > 0 ? (
          <>
            <Parcela mini data={plotData(item)} />
            <p className="m-0 mt-2 text-base tabular-nums text-gray-600">
              {sold === 0 ? 'Aún sin ventas' : <>Vendido: <strong className="font-semibold text-gray-900">{fmtInt(sold)}</strong></>} de {fmtInt(total)} {unit.many}
            </p>
          </>
        ) : <p className="m-0 text-base text-gray-600">Sin capacidad definida.</p>}
      </div>
    </li>
  );
};

const Pagination: React.FC<{ currentPage: number; totalPages: number; onPageChange: (page: number) => void }> = ({
  currentPage,
  totalPages,
  onPageChange,
}) => {
  if (totalPages <= 1) return null;
  return (
    <nav className="flex items-center justify-center gap-4 mt-8" aria-label="Paginación">
      <button type="button" onClick={() => onPageChange(currentPage - 1)} disabled={currentPage === 1} className={btn.secondary}>
        Anterior
      </button>
      <span className="text-base text-gray-600 tabular-nums">
        Página {currentPage} de {totalPages}
      </span>
      <button type="button" onClick={() => onPageChange(currentPage + 1)} disabled={currentPage === totalPages} className={btn.secondary}>
        Siguiente
      </button>
    </nav>
  );
};

/** Mis proyectos, en el orden en que los entrega la API. */
const PartnerProjects: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [projects, setProjects] = useState<ProjectInCycle[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 0 });
  const [toDelete, setToDelete] = useState<EsgProject | null>(null);
  const [deleting, setDeleting] = useState(false);

  const currentStatus = searchParams.get('status') || '';
  const currentPage = parseInt(searchParams.get('page') || '1', 10);

  const loadProjects = async (current = () => true) => {
    setLoading(true);
    setFailed(false);
    try {
      const result = await getPartnerProjects({ page: currentPage, limit: 10, status: currentStatus || undefined });
      if (!result) throw new Error('sin respuesta');
      const items = await Promise.all((result.projects || []).map(async (project): Promise<ProjectInCycle> => {
        const evidences = await getProjectEvidence(project.id).then((r) => r?.data?.evidences ?? null, () => null);
        return { project, evidences, cycle: cycleOf(project, evidences) };
      }));
      if (!current()) return;
      setProjects(items);
      // La API devuelve la paginación en snake_case o camelCase
      const pag = result.pagination || {};
      setPagination({
        page: pag.page || 1,
        total: pag.total || 0,
        totalPages: pag.total_pages || pag.totalPages || 1,
      });
    } catch {
      if (current()) setFailed(true);
    } finally {
      if (current()) setLoading(false);
    }
  };

  useEffect(() => {
    let live = true;
    loadProjects(() => live);
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStatus, currentPage]);

  const isNew = !loading && !failed && !currentStatus && projects.length === 0;
  useViewHeader(useMemo(() => (isNew ? null : {
    actions: <Link to="/partner/projects/create" className={`campo ${btn.primary}`}>Nuevo proyecto</Link>,
  }), [isNew]));

  const setParam = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setSearchParams(next);
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      const ok = await deleteProject(toDelete.id);
      if (!ok) throw new Error('no eliminado');
      toast.success('Proyecto eliminado');
      setToDelete(null);
      loadProjects();
    } catch {
      toast.error('No pudimos eliminar el proyecto. Inténtalo de nuevo.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      {isNew ? (
        <PageHeader
          title="Crea tu primer proyecto"
          subtitle="Necesitas al menos 3 fotos de la operación y un documento técnico en PDF. Nuestro equipo lo revisa antes de publicarlo."
          actions={<Link to="/partner/projects/create" className={btn.primary}>Crear proyecto</Link>}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className={H2} role="status">
              {loading ? 'Cargando tus proyectos' : failed ? 'Tus proyectos' : `${fmtInt(pagination.total)} ${pagination.total === 1 ? 'proyecto' : 'proyectos'}${currentStatus ? ' con este estado' : ''}`}
            </h2>
            <div className="max-sm:w-full">
              <label htmlFor="p-estado" className="sr-only">Filtrar por estado</label>
              <select id="p-estado" value={currentStatus} onChange={(e) => setParam({ status: e.target.value || null, page: null })} className={`${inputCls} sm:w-56`}>
                {STATUS_FILTERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
              </select>
            </div>
          </div>
          <div className="mt-5">
            {loading ? (
              <div className="flex flex-col gap-6" aria-hidden="true">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-44" />)}</div>
            ) : failed ? (
              <ErrorState title="No pudimos cargar tus proyectos" onRetry={() => loadProjects()} />
            ) : projects.length === 0 ? (
              <div className="border-y border-gray-200 py-8">
                <p className="m-0 text-base text-gray-600">No hay proyectos con este estado.</p>
                <button type="button" className={`${btn.secondary} mt-4`} onClick={() => setParam({ status: null, page: null })}>Ver todos</button>
              </div>
            ) : (
              <>
                <ul className="m-0 list-none divide-y divide-gray-300 border-y border-gray-300 p-0">
                  {projects.map((item) => <ProjectRow key={item.project.id} item={item} onDelete={setToDelete} />)}
                </ul>
                <Pagination
                  currentPage={pagination.page}
                  totalPages={pagination.totalPages}
                  onPageChange={(page) => setParam({ page: String(page) })}
                />
              </>
            )}
          </div>
        </>
      )}

      <Dialog
        open={!!toDelete}
        title="¿Eliminar este proyecto?"
        onClose={() => setToDelete(null)}
        busy={deleting}
        footer={
          <>
            <button type="button" className={btn.secondary} onClick={() => setToDelete(null)} disabled={deleting}>
              Cancelar
            </button>
            <button type="button" className={btn.danger} onClick={confirmDelete} disabled={deleting}>
              {deleting ? 'Eliminando…' : 'Eliminar'}
            </button>
          </>
        }
      >
        <p className="m-0">
          Se eliminará <strong>{toDelete?.name}</strong>. Esta acción no se puede deshacer.
        </p>
      </Dialog>
    </div>
  );
};

export default PartnerProjects;
