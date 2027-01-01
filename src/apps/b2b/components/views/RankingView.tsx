import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Reveal from '../../../../shared/components/panel/Reveal';
import { withPanelTransition } from '../../../../shared/components/panel/viewTransition';
import { useAuth } from '../../../auth/context/AuthContext';
import { getB2BRanking, type RankingEntry, type RankingPeriod } from '../../services/rankingService';
import { btn, Card, cx, ErrorState, fmtInt, Skeleton } from '../../ui';
import { EmptyScene, FilterChips, plural, tab, tco2 } from '../viewKit';

const COMPANY_TYPE_LABEL: Record<string, string> = {
  TRAVEL_AGENCY: 'Aerolíneas y agencias',
  TRANSPORT: 'Transporte',
  LOGISTICS: 'Logística',
  CORPORATE: 'Corporativo',
  EVENTS: 'Eventos',
  OTHER: 'Otro rubro',
};
const PERIODS: { id: RankingPeriod; label: string }[] = [
  { id: 'all', label: 'Todo el tiempo' },
  { id: 'year', label: 'Último año' },
  { id: 'month', label: 'Último mes' },
];
const tonsOf = (e: RankingEntry) => Number(e.tonsTco2) || 0;

const RankingView: React.FC = () => {
  const { user } = useAuth();
  const [ranking, setRanking] = useState<RankingEntry[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [period, setPeriod] = useState<RankingPeriod>('all');

  // Los datos anteriores siguen a la vista hasta que llegan los del nuevo periodo.
  const load = useCallback(async (p: RankingPeriod) => {
    try {
      const data = await getB2BRanking(p);
      withPanelTransition(() => {
        setRanking(data?.ranking ?? []);
        setStatus('ready');
      });
    } catch {
      setStatus('failed');
    }
  }, []);
  useEffect(() => { load(period); }, [load, period]);

  if (status === 'loading') {
    return (
      <div className="flex flex-col gap-6" aria-busy="true">
        <p className="sr-only" role="status">Cargando el ranking</p>
        <Skeleton className="h-24 max-w-lg" />
        <Skeleton className="h-80" />
      </div>
    );
  }
  if (status === 'failed') return <ErrorState title="No pudimos cargar el ranking" onRetry={() => { setStatus('loading'); load(period); }} />;

  const isMine = (e: RankingEntry) => e.isCurrentCompany || (Boolean(user?.companyId) && e.companyId === user?.companyId);
  const me = ranking.find(isMine);
  const next = me ? ranking.find((e) => e.position === me.position - 1) : undefined;
  const max = Math.max(0, ...ranking.map(tonsOf));
  const filters = <FilterChips label="Periodo" value={period} onChange={(p) => setPeriod(p as RankingPeriod)} options={PERIODS} />;

  if (ranking.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        {filters}
        <EmptyScene
          image="ranking"
          title={period === 'all' ? 'Aún no hay empresas en el ranking' : 'Sin empresas en este periodo'}
          text="Aquí verás tu puesto según las toneladas que compensó cada empresa."
        >
          <Link to={tab('proyectos')} className={btn.primary}>Ver proyectos</Link>
        </EmptyScene>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div>
          <h2 className="m-0 font-semibold leading-tight text-gray-900 tabular-nums">
            {me ? <span className="font-display text-3xl sm:text-4xl">Puesto {fmtInt(me.position)} de {fmtInt(ranking.length)}</span> : <span className="text-2xl">Tu empresa aún no aparece</span>}
          </h2>
          <p className="m-0 mt-2 max-w-[60ch] text-base text-gray-600 tabular-nums">
            {!me && 'Entra al ranking con la primera orden aprobada de este periodo.'}
            {me && next && `Compensó ${tco2(tonsOf(me))}. Para alcanzar a ${next.razonSocial} faltan ${tco2(Math.max(0, tonsOf(next) - tonsOf(me)))}.`}
            {me && !next && `Compensó ${tco2(tonsOf(me))}, más que ninguna otra.`}
          </p>
        </div>
        {filters}
      </div>

      <Card className="px-5 sm:px-6">
        <Reveal>
          <ol className="m-0 list-none divide-y divide-gray-200 p-0">
            {ranking.map((e) => {
              const mine = isMine(e);
              return (
                <li key={e.companyId} className="ctv-move flex items-center gap-4 py-4 sm:gap-6" style={{ '--ctv-name': `b2b-puesto-${e.companyId}` } as React.CSSProperties}>
                  <span className={cx('w-8 flex-shrink-0 text-center font-display text-2xl font-semibold tabular-nums', e.position <= 3 || mine ? 'text-gray-900' : 'text-gray-600')}>{e.position}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-4">
                      <p className="m-0 min-w-0 text-base font-semibold text-gray-900 [overflow-wrap:anywhere]">
                        {e.razonSocial}{mine && <span className="font-normal text-gray-600"> (tu empresa)</span>}
                      </p>
                      <p className="m-0 flex-shrink-0 text-base font-semibold text-gray-900 tabular-nums">{tco2(tonsOf(e))}</p>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-sm bg-gray-200" aria-hidden="true">
                      <div className={cx('ctv-fill', mine ? 'bg-brand-600' : 'bg-brand-900')} style={{ '--ctv-v': max ? (tonsOf(e) / max) * 100 : 0 } as React.CSSProperties} />
                    </div>
                    <p className="m-0 mt-2 flex justify-between gap-4 text-sm text-gray-600 tabular-nums">
                      <span>{COMPANY_TYPE_LABEL[e.companyType] ?? e.companyType}</span>
                      <span>{plural(e.ordersCount, 'orden', 'órdenes')}</span>
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </Reveal>
      </Card>
    </div>
  );
};

export default RankingView;
