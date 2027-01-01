import React, { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { formatCLP, formatCLPPerTon } from '../../../utils/currency';
import { calculateTonsFromUnits, calculateUnitsFromKg } from '../../../utils/carbon';
import {
  FaGlobeAmericas, FaCertificate, FaSpinner, FaShieldAlt, FaExternalLinkAlt, FaExclamationTriangle,
} from 'react-icons/fa';
import B2CLayout from '../components/B2CLayout';
import { SandboxHelp, useIsSandbox } from '../components/SandboxHelp';
import ForestPassage from '../components/ForestPassage';
import Reveal from '../../../shared/components/panel/Reveal';
import { withPanelTransition } from '../../../shared/components/panel/viewTransition';
import b2cApi, { createPaymentTransaction, type B2CProject } from '../services/b2cApi';
import { getErrorMessage } from '../../../shared/utils/errorHandler';
import {
  Badge, Card, Dialog, EmptyState, ErrorState, Progress, Skeleton, btn, cx, fmtInt, fmtNum, projectTypeLabel, unitFor,
} from '../ui';

/** Proyectos disponibles y pago de la compensación (Webpay). */

/** Porcentaje del cupo del mes ya vendido, calculado con los mismos números que se muestran. */
const monthlySoldPct = (p: B2CProject) => {
  const approved = p.monthlyStockApproved || 0;
  const sold = Math.max(approved - (p.monthlyStockRemaining || 0), 0);
  return approved ? Math.round((sold / approved) * 100) : 0;
};

const unitName = (p: B2CProject) => p.impact_unit || 'unidades';

/** Pago mínimo que acepta Webpay; el backend valida lo mismo (create-transaction). */
const WEBPAY_MIN_CLP = 50;

const B2CProjectsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [projects, setProjects] = useState<B2CProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedProject, setSelectedProject] = useState<B2CProject | null>(null);
  const [filter, setFilter] = useState<string>('all');
  const [payingProjectId, setPayingProjectId] = useState<string | null>(null);
  // CTV-64: el estado tarda un render en bloquear el botón; un doble clic
  // rápido alcanzaba a crear dos transacciones Webpay. El ref bloquea al instante.
  const payingRef = useRef(false);
  // Aceptación explícita de términos y de la exclusión del retracto (Ley 19.496 art. 3 bis):
  // sin ella la exclusión no es oponible al consumidor.
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const isSandbox = useIsSandbox();

  // Contexto que llega desde la calculadora
  // Orden 9: calcIds=a,b,c llega desde "Mis viajes" al juntar varios viajes.
  const calcId = searchParams.get('calcId');
  const calcIds = (searchParams.get('calcIds') || '').split(',').map((s) => s.trim()).filter(Boolean);
  const calculationIds = calcIds.length > 0 ? calcIds : calcId ? [calcId] : [];
  const tonsParam = searchParams.get('tons');
  const kgParam = searchParams.get('kg');
  const emissionsKg = kgParam ? parseFloat(kgParam) : tonsParam ? parseFloat(tonsParam) * 1000 : null;
  const hasCalculation = Boolean(calculationIds.length > 0 && emissionsKg && emissionsKg > 0);
  const tripCount = calculationIds.length;
  const footprint = emissionsKg ? (emissionsKg < 10 ? fmtNum(emissionsKg, 2) : fmtInt(emissionsKg)) : '';

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        setLoading(true);
        setLoadError(null);
        const data = await b2cApi.getPublicProjects();
        setProjects(data);
      } catch (err: any) {
        console.error('Error fetching projects:', err);
        setLoadError(getErrorMessage(err, 'No pudimos cargar los proyectos. Vuelve a intentarlo en unos momentos.'));
      } finally {
        setLoading(false);
      }
    };
    fetchProjects();
  }, [reloadKey]);

  /** Total en CLP de compensar la huella del usuario con un proyecto. */
  const getProjectTotalCLP = (project: B2CProject): number | null => {
    if (!emissionsKg || project.pricePerTonCLP <= 0) return null;
    return Math.round(emissionsKg * (project.pricePerTonCLP / 1000));
  };

  // Al volver con "Atrás" desde Webpay el navegador puede restaurar la página
  // tal cual quedó (botón bloqueado); se desbloquea al mostrarse de nuevo.
  useEffect(() => {
    const onPageShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      payingRef.current = false;
      setPayingProjectId(null);
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, []);

  /** Inicia el pago en Webpay para un proyecto. */
  const handlePayProject = async (project: B2CProject) => {
    if (calculationIds.length === 0 || payingRef.current) return;
    payingRef.current = true;
    setPayingProjectId(project.id);
    setError(null);
    let redirecting = false;
    try {
      const physicalUnits =
        project.carbon_capture_per_unit && emissionsKg
          ? calculateUnitsFromKg(emissionsKg, project.carbon_capture_per_unit)
          : undefined;

      const data = await createPaymentTransaction({
        calculationId: calculationIds[0],
        calculationIds,
        projectId: project.id,
        physicalUnits,
        co2KgToFreeze: emissionsKg ?? undefined,
      });

      if (data.success && data.url && data.token) {
        const form = document.createElement('form');
        form.method = 'POST';
        form.action = data.url;
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = 'token_ws';
        input.value = data.token;
        form.appendChild(input);
        document.body.appendChild(form);
        // Se queda bloqueado: el navegador está saliendo hacia Webpay.
        redirecting = true;
        form.submit();
        return;
      }
      setError('No pudimos iniciar el pago. Vuelve a intentarlo o prueba con otro método.');
    } catch (err: any) {
      console.error('Error creating payment:', err);
      setError(getErrorMessage(err, 'No pudimos iniciar el pago. Vuelve a intentarlo o prueba con otro método.'));
    } finally {
      if (!redirecting) {
        payingRef.current = false;
        setPayingProjectId(null);
      }
    }
  };

  const uniqueTypes = [...new Set(projects.map((p) => p.projectType))];
  const filters = [{ id: 'all', label: 'Todos' }, ...uniqueTypes.map((t) => ({ id: t, label: projectTypeLabel(t) }))];
  const filteredProjects = filter === 'all' ? projects : projects.filter((p) => p.projectType === filter);

  const layout = (content: React.ReactNode) => (
    <B2CLayout
      title="Proyectos"
      condensed={hasCalculation && !loading && !loadError ? { summary: `${footprint} kg CO₂e por compensar` } : undefined}
    >
      {/* Mismo lugar en todos los estados: no se reinicia al terminar la carga. */}
      <ForestPassage ready={!loading} />
      {content}
    </B2CLayout>
  );

  if (loading) {
    return layout(
      <div className="space-y-3" aria-busy="true">
        <p className="sr-only">Cargando proyectos</p>
        {[0, 1].map((i) => <Skeleton key={i} className="h-40" />)}
      </div>,
    );
  }

  if (loadError) {
    return layout(<ErrorState title="No pudimos cargar los proyectos" text={loadError} onRetry={() => setReloadKey((k) => k + 1)} />);
  }

  const openProject = (project: B2CProject) => {
    setSelectedProject(project);
    setAcceptedTerms(false);
    setError(null);
  };
  const place = (p: B2CProject) => [p.region, p.country].filter(Boolean).join(', ');

  return layout(
    <div className="space-y-6">
      {hasCalculation ? (
        <div>
          <h2 className="m-0 text-2xl font-semibold leading-tight text-gray-900 tabular-nums">
            {tripCount > 1 ? `Tus ${tripCount} viajes suman` : 'Tu huella es de'}{' '}
            {footprint} kg CO₂e
          </h2>
          <p className="m-0 mt-1.5 text-base text-gray-600">Elige un proyecto: el precio se calcula según tu huella.</p>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="m-0 text-base text-gray-600">Calcula tu huella para ver cuánto pagarías en cada proyecto.</p>
          <Link to="/b2c/calculator" className={btn.secondary}>Calcular mi huella</Link>
        </div>
      )}

      {error && !selectedProject && (
        <div role="alert" className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 text-base font-semibold text-gray-900">
          {filteredProjects.length === 1 ? '1 proyecto disponible' : `${filteredProjects.length} proyectos disponibles`}
        </h2>
        {filters.length > 2 && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por tipo de proyecto">
            {filters.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => withPanelTransition(() => setFilter(f.id))}
                aria-pressed={filter === f.id}
                className={cx(
                  'min-h-11 sm:min-h-9 rounded-lg border px-3.5 text-sm font-medium cursor-pointer',
                  filter === f.id ? 'bg-brand-900 border-brand-900 text-white' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-100',
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {filteredProjects.length === 0 ? (
        <Card>
          <EmptyState
            icon={FaGlobeAmericas}
            title="No hay proyectos disponibles"
            text={filter !== 'all' ? 'No hay proyectos de este tipo por ahora.' : 'Vuelve pronto: estamos incorporando nuevos proyectos.'}
          />
        </Card>
      ) : (
        <Reveal as="ul" stagger className="list-none m-0 p-0 grid grid-cols-1 gap-3">
          {filteredProjects.map((project) => {
            const soldOut = project.isSoldOut;
            const photo = project.photos?.[0]?.thumbnailUrl || project.photos?.[0]?.url || null;
            const approved = project.monthlyStockApproved || 0;
            const sold = Math.max(approved - (project.monthlyStockRemaining || 0), 0);
            const total = hasCalculation ? getProjectTotalCLP(project) : null;
            return (
              <li
                key={project.id}
                className="ctv-move group relative flex flex-col md:flex-row overflow-hidden rounded-xl border border-gray-200 bg-white transition-colors hover:border-brand-900"
                style={{ '--ctv-name': `proyecto-${project.id}` } as React.CSSProperties}
              >
                {photo && (
                  <div className="relative h-36 flex-shrink-0 overflow-hidden md:h-auto md:w-52">
                    <img
                      src={photo}
                      alt=""
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-[450ms] motion-safe:ease-out motion-safe:group-hover:scale-105"
                    />
                  </div>
                )}

                <div className="flex-1 min-w-0 p-5">
                  <h3 className="m-0 text-base font-semibold leading-snug text-gray-900">{project.name}</h3>
                  <p className="m-0 mt-1 text-sm text-gray-500">
                    {[projectTypeLabel(project.projectType), place(project), project.partner?.name].filter(Boolean).join(' · ')}
                  </p>
                  {(soldOut || project.veritasAI?.level) && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {soldOut && <Badge tone="warning">Agotado este mes</Badge>}
                      {project.veritasAI?.level && (
                        <Badge tone="success" icon={FaShieldAlt}>
                          Veritas AI{project.veritasAI.finalScore !== null ? ` · ${project.veritasAI.finalScore}` : ''}
                        </Badge>
                      )}
                    </div>
                  )}
                  {project.description && <p className="m-0 mt-2 line-clamp-2 text-sm text-gray-600">{project.description}</p>}
                  <p className="m-0 mt-3 text-sm text-gray-700">
                    {fmtInt(project.availableUnits)} {unitFor(project.availableUnits, unitName(project))} disponibles este mes
                    {project.carbon_capture_per_unit && project.availableUnits > 0
                      ? ` (${fmtNum(calculateTonsFromUnits(project.availableUnits, project.carbon_capture_per_unit), 2)} t CO₂e)`
                      : ''}
                  </p>
                  <Progress value={monthlySoldPct(project)} label="Cupo del mes vendido" className="mt-2 max-w-xs" />
                  <p className="m-0 mt-1.5 text-xs text-gray-500">
                    {fmtInt(sold)} de {fmtInt(approved)} {unitFor(approved, unitName(project))} del cupo mensual ya compensados
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 p-5 md:w-60 md:flex-col md:items-end md:justify-center md:border-t-0 md:border-l">
                  <div className="md:text-right">
                    <div className="text-sm text-gray-500">{total ? 'Total a pagar' : 'Precio'}</div>
                    <div className={cx('font-display font-semibold text-gray-900 tabular-nums', total ? 'text-2xl' : 'text-base')}>
                      {total ? formatCLP(total) : formatCLPPerTon(project.pricePerTonCLP)}
                    </div>
                    {total ? <div className="text-xs text-gray-500">{formatCLPPerTon(project.pricePerTonCLP)}</div> : null}
                  </div>
                  {/* after:inset-0 deja toda la fila como área de clic. */}
                  <button
                    type="button"
                    className={cx(soldOut || !hasCalculation ? btn.secondary : btn.primary, 'after:absolute after:inset-0')}
                    onClick={() => openProject(project)}
                  >
                    {soldOut ? 'Ver detalle' : hasCalculation ? 'Elegir este proyecto' : 'Ver proyecto'}
                    <span className="sr-only">: {project.name}</span>
                  </button>
                </div>
              </li>
            );
          })}
        </Reveal>
      )}

      <Dialog
        open={selectedProject !== null}
        title={selectedProject?.name ?? ''}
        onClose={() => setSelectedProject(null)}
        busy={payingProjectId !== null}
      >
      {selectedProject && (() => {
        const p = selectedProject;
        const soldOut = p.isSoldOut;
        const approved = p.monthlyStockApproved || 0;
        const sold = Math.max(approved - (p.monthlyStockRemaining || 0), 0);
        const heroPhoto = p.photos?.[0]?.url ?? null;
        const veritas = p.veritasAI;
        const veritasLabel = veritas?.level
          ? `${veritas.level}${veritas.finalScore !== null ? ` · ${veritas.finalScore} de 100` : ''}`
          : null;

        // Validación de stock
        const neededUnits =
          hasCalculation && emissionsKg && p.carbon_capture_per_unit ? calculateUnitsFromKg(emissionsKg, p.carbon_capture_per_unit) : null;
        const availableStock = p.monthlyStockRemaining ?? 0;
        const hasInsufficientStock = neededUnits !== null && neededUnits > availableStock;
        // Webpay no acepta menos de $50 (el backend responde AMOUNT_BELOW_MINIMUM).
        const totalForMin = hasCalculation ? getProjectTotalCLP(p) : null;
        const belowMinimum = totalForMin !== null && totalForMin < WEBPAY_MIN_CLP;
        const isCtaDisabled = soldOut || hasInsufficientStock || belowMinimum || payingProjectId !== null || (hasCalculation && !acceptedTerms);
        const canPay = hasCalculation && !soldOut && !hasInsufficientStock && !belowMinimum;

        // Co-beneficios: arreglo de textos u objeto { clave: true }
        const raw = p.coBenefits;
        const coBenefits: string[] = Array.isArray(raw)
          ? raw.map(String)
          : raw && typeof raw === 'object'
          ? Object.entries(raw).filter(([, v]) => v).map(([k]) => k)
          : [];

        const total = hasCalculation ? getProjectTotalCLP(p) : null;
        const tons = tonsParam ? parseFloat(tonsParam) : (emissionsKg ?? 0) / 1000;
        const row = 'flex justify-between gap-3';

        return (
          <div className="flex flex-col gap-4 pb-3">
            <p className="m-0 text-sm text-gray-500">
              {[projectTypeLabel(p.projectType), place(p), p.partner?.name].filter(Boolean).join(' · ')}
            </p>

            <dl className="m-0 space-y-1.5 rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm tabular-nums">
              {total ? (
                <div className={row}>
                  <dt className="text-gray-600">Compensas</dt>
                  <dd className="m-0 font-medium text-gray-900">{fmtNum(tons, 3)} t CO₂e</dd>
                </div>
              ) : null}
              {neededUnits !== null && p.impact_unit && (
                <div className={row}>
                  <dt className="text-gray-600">Tu aporte</dt>
                  <dd className="m-0 font-medium text-gray-900">{fmtInt(neededUnits)} {unitFor(neededUnits, p.impact_unit)}</dd>
                </div>
              )}
              <div className={row}>
                <dt className="text-gray-600">Precio</dt>
                <dd className="m-0 font-medium text-gray-900">{formatCLPPerTon(p.pricePerTonCLP)}</dd>
              </div>
              {total ? (
                <div className={cx(row, 'items-baseline border-t border-gray-200 pt-2')}>
                  <dt className="font-semibold text-gray-900">Total a pagar</dt>
                  <dd className="m-0 font-display text-2xl font-semibold text-gray-900">{formatCLP(total)}</dd>
                </div>
              ) : null}
            </dl>

            {hasInsufficientStock && neededUnits !== null && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="note">
                <FaExclamationTriangle className="mt-0.5 flex-shrink-0" aria-hidden="true" />
                <p className="m-0">
                  <b>Stock insuficiente.</b> Tu huella necesita {fmtInt(neededUnits)} {unitFor(neededUnits, unitName(p))} y este proyecto tiene{' '}
                  {fmtInt(availableStock)} disponibles este mes.
                </p>
              </div>
            )}

            {belowMinimum && !soldOut && !hasInsufficientStock && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="note">
                <b>El monto es menor al mínimo de Webpay ({formatCLP(WEBPAY_MIN_CLP)}).</b> Junta este viaje con otros
                pendientes y compénsalos en un solo pago.{' '}
                <Link to="/b2c/flights" className="font-semibold text-amber-900 underline">Elegir viajes</Link>
              </div>
            )}

            {canPay && isSandbox && <SandboxHelp />}

            {canPay && (
              <label className="flex items-start gap-2.5 text-sm text-gray-600 cursor-pointer leading-relaxed">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-1 size-5 flex-shrink-0 accent-brand-700"
                />
                <span>
                  Acepto los{' '}
                  <Link to="/terminos" target="_blank" className="text-brand-700 underline">Términos y Condiciones</Link>{' '}
                  y entiendo que, al confirmarse el pago, la compensación se asigna de inmediato y{' '}
                  <Link to="/reembolsos" target="_blank" className="text-brand-700 underline">no aplica el derecho de retracto</Link>.
                </span>
              </label>
            )}

            <div className="flex flex-col gap-2">
              <button
                type="button"
                className={cx(btn.primary, 'w-full')}
                disabled={isCtaDisabled}
                onClick={() => {
                  if (isCtaDisabled) return;
                  if (hasCalculation) handlePayProject(p);
                  else { setSelectedProject(null); window.location.href = '/b2c/calculator'; }
                }}
              >
                {payingProjectId === p.id ? (
                  <><FaSpinner className="animate-spin" aria-hidden="true" /> Procesando pago…</>
                ) : soldOut ? (
                  'Agotado este mes'
                ) : hasInsufficientStock ? (
                  'Stock insuficiente este mes'
                ) : belowMinimum ? (
                  `Mínimo de pago: ${formatCLP(WEBPAY_MIN_CLP)}`
                ) : hasCalculation ? (
                  'Pagar con Webpay'
                ) : (
                  'Calcular mi huella'
                )}
              </button>
              {canPay && !acceptedTerms && (
                <p className="m-0 text-center text-xs text-gray-500">Marca la casilla de términos para pagar.</p>
              )}
              {error && (
                <div role="alert" className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>
              )}
            </div>

            <div className="flex flex-col gap-3 border-t border-gray-200 pt-4">
              <h3 className="m-0 text-sm font-semibold text-gray-900">Sobre el proyecto</h3>
              {heroPhoto && <img src={heroPhoto} alt="" className="h-40 w-full rounded-lg object-cover" />}
              {p.description && <p className="m-0 text-sm leading-relaxed text-gray-600">{p.description}</p>}
              {(veritasLabel || p.certification) && (
                <p className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-700">
                  {veritasLabel && (
                    <span className="flex items-center gap-1.5">
                      <FaShieldAlt className="text-brand-700" aria-hidden="true" /> Evaluado por Veritas AI: <b>{veritasLabel}</b>
                    </span>
                  )}
                  {p.certification && (
                    <span className="flex items-center gap-1.5">
                      <FaCertificate className="text-brand-700" aria-hidden="true" /> {p.certification}
                    </span>
                  )}
                </p>
              )}
              {coBenefits.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {coBenefits.map((c) => <Badge key={c} tone="success">{c}</Badge>)}
                </div>
              )}
              <div>
                <Progress value={monthlySoldPct(p)} label="Cupo del mes vendido" />
                <p className="m-0 mt-1.5 text-xs text-gray-500">
                  {fmtInt(sold)} de {fmtInt(approved)} {unitFor(approved, unitName(p))} del cupo mensual ya compensados
                </p>
              </div>
              {p.transparencyUrl ? (
                <a href={p.transparencyUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm text-brand-700 underline">
                  Ver evidencia y auditoría del proyecto <FaExternalLinkAlt className="text-xs" aria-hidden="true" />
                </a>
              ) : (
                <p className="m-0 text-sm text-gray-500">La página de transparencia estará disponible pronto.</p>
              )}
            </div>
          </div>
        );
      })()}
      </Dialog>
    </div>,
  );
};

export default B2CProjectsPage;
