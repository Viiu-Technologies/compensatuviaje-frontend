import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { SproutSvg, GlobeSvg, TreeSvg } from '../components/badges/BadgeSvgs';
import { fmtKgAuto } from '../ui/format';
import { Progress, Skeleton, btn, cx } from '../ui';
import { useForceLightTheme } from '../../../shared/utils/useForceLightTheme';
import { useTailwindSpacing } from '../../../shared/utils/useTailwindSpacing';
import '../../../shared/components/panel/panel.css';

const API_URL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_APP_API_URL ||
  'http://localhost:3001/api';

interface ImpactData {
  nombre: string;
  avatarUrl: string | null;
  totalCompensatedKg: number;
  level: {
    slug: string;
    title: string;
    emoji: string;
    gradient: string[];
  } | null;
}

const BADGE_LEVELS = [
  { slug: 'semilla', title: 'Semilla Climática', threshold: 0.001, Svg: SproutSvg },
  { slug: 'viajero', title: 'Viajero Consciente', threshold: 1000, Svg: GlobeSvg },
  { slug: 'guardian', title: 'Guardián del Clima', threshold: 5000, Svg: TreeSvg },
];

// CTV-67: mismo formato que el resto del área B2C y que la imagen para compartir.
const formatKg = (kg: number): string => (kg >= 1000 ? fmtKgAuto(kg) : `${Math.round(kg).toLocaleString('es-CL')} kg`);

const Frame: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="ctv-panel min-h-screen font-sans">
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex min-h-16 max-w-2xl items-center px-4 sm:px-6">
        <Link to="/" className="inline-flex min-h-11 items-center">
          <img src="/images/brand/logo-horizontal-clean.svg" alt="CompensaTuViaje" className="h-7 w-auto" />
        </Link>
      </div>
    </header>
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">{children}</main>
  </div>
);

const PublicImpactProfile: React.FC = () => {
  useTailwindSpacing();
  useForceLightTheme();
  const { userId } = useParams<{ userId: string }>();
  const [data, setData] = useState<ImpactData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!userId) return;
    fetch(`${API_URL}/public/share/profile/${userId}/data`)
      .then(r => {
        if (r.status === 404) { setNotFound(true); return null; }
        return r.json();
      })
      .then(json => {
        if (json?.success) setData(json);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [userId]);

  if (loading) {
    return (
      <Frame>
        <p className="sr-only" role="status">Cargando el perfil</p>
        <Skeleton className="h-48" />
        <Skeleton className="mt-4 h-64" />
      </Frame>
    );
  }

  if (notFound || !data) {
    return (
      <Frame>
        <h1 className="m-0 text-2xl font-semibold text-gray-900">No encontramos este perfil</h1>
        <p className="mt-2 mb-6 text-gray-600">El enlace puede haber expirado o tener un error.</p>
        <Link to="/b2c/calculator" className={btn.primary}>Calcular mi huella</Link>
      </Frame>
    );
  }

  const { nombre, avatarUrl, level } = data;
  const totalKg = data.totalCompensatedKg ?? 0;
  const firstName = nombre.split(' ')[0];
  const trees = Math.round(totalKg / 21);
  const flights = Math.round(totalKg / 115); // promedio de un vuelo corto

  return (
    <Frame>
      <div className="flex items-center gap-4">
        {avatarUrl ? (
          <img src={avatarUrl} alt="" width={64} height={64} className="h-16 w-16 flex-shrink-0 rounded-full object-cover" />
        ) : (
          <span className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full bg-brand-900 text-2xl font-semibold text-white" aria-hidden="true">
            {nombre[0]?.toUpperCase()}
          </span>
        )}
        <div className="min-w-0">
          <p className="m-0 truncate text-base font-semibold text-gray-900">{nombre}</p>
          {level && <p className="m-0 text-sm text-gray-600">Insignia actual: {level.title}</p>}
        </div>
      </div>

      <h1 className="mt-6 mb-0 text-3xl sm:text-4xl font-semibold leading-tight text-gray-900 tabular-nums">
        {totalKg > 0
          ? `${firstName} compensó ${formatKg(totalKg)} de CO₂ de sus viajes`
          : `${firstName} todavía no registra compensaciones`}
      </h1>
      {(trees > 0 || flights > 0) && (
        <p className="mt-3 mb-0 text-base text-gray-600">
          Equivale a {[
            trees > 0 ? `lo que absorben ${trees.toLocaleString('es-CL')} ${trees === 1 ? 'árbol' : 'árboles'} en un año` : null,
            flights > 0 ? `${flights.toLocaleString('es-CL')} ${flights === 1 ? 'vuelo corto' : 'vuelos cortos'}` : null,
          ].filter(Boolean).join(', o a ')}.
        </p>
      )}

      <section className="mt-8 rounded-xl border border-gray-200 bg-white p-5 sm:p-6">
        <h2 className="m-0 text-base font-semibold text-gray-900">Insignias</h2>
        <ul className="m-0 mt-2 list-none divide-y divide-gray-100 p-0">
          {BADGE_LEVELS.map(({ slug, title, threshold, Svg }) => {
            const unlocked = totalKg >= threshold;
            return (
              <li key={slug} className="flex items-center gap-4 py-4">
                <span className={cx('h-14 w-14 flex-shrink-0', !unlocked && 'grayscale opacity-40')} aria-hidden="true">
                  <Svg />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="m-0 text-sm font-semibold text-gray-900">{title}</p>
                  <p className={cx('m-0 text-sm', unlocked ? 'text-brand-700' : 'text-gray-600')}>
                    {unlocked
                      ? 'Desbloqueada'
                      : threshold < 1 ? 'Se activa con la primera compensación' : `Faltan ${formatKg(Math.ceil(threshold - totalKg))}`}
                  </p>
                  {!unlocked && threshold > 1 && (
                    <Progress value={(totalKg / threshold) * 100} label={`Avance hacia ${title}`} className="mt-2 h-1.5" />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="mt-8">
        <p className="m-0 mb-4 text-gray-600">
          Calcula las emisiones de tus viajes y compénsalas con proyectos de carbono.
        </p>
        <Link to="/b2c/calculator" className={btn.primary}>Calcular mi huella</Link>
      </div>
    </Frame>
  );
};

export default PublicImpactProfile;
