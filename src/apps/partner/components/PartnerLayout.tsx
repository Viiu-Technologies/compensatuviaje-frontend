import React, { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/context/AuthContext';
import { usePartnerContext } from '../context/PartnerContext';
import PanelShell, { type PanelNavItem } from '../../../shared/components/panel/PanelShell';
import Reveal from '../../../shared/components/panel/Reveal';
import { ViewHeaderContext, type ViewHeader } from '../../../shared/components/panel/viewHeader';
import { useForceLightTheme } from '../../../shared/utils/useForceLightTheme';
import { useTailwindSpacing } from '../../../shared/utils/useTailwindSpacing';
import { btn, cx } from '../ui';
import { Brote, Comprobante, Persona, Refugio, Sello } from './dibujos';
import './campo.css';

const HOME = '/partner';

/**
 * Marco del portal de partners.
 *
 * Doble candado: sin el perfil completo solo se entra a Resumen, Mi perfil y
 * Mis pagos; los proyectos piden además la verificación aprobada por el equipo.
 */
const PartnerLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { profile, onboarding, kybStatus, isDataLoaded, isProfileComplete, isKybVerified } = usePartnerContext();
  const [header, setHeader] = useState<ViewHeader | null>(null);
  useForceLightTheme();
  useTailwindSpacing();

  // Candados: redirige si se entra por URL a una sección bloqueada.
  useEffect(() => {
    if (!isDataLoaded) return;
    if (!isProfileComplete) {
      if (pathname.includes('/partner/kyb') || pathname.includes('/partner/projects')) {
        navigate('/partner/profile', { replace: true });
      }
    } else if (!isKybVerified && pathname.includes('/partner/projects')) {
      navigate('/partner/kyb', { replace: true });
    }
  }, [isProfileComplete, isKybVerified, pathname, navigate, isDataLoaded]);

  const unknown = isDataLoaded && (!onboarding || !kybStatus);
  const needsProfile = isDataLoaded && !isProfileComplete;
  const needsKyb = isDataLoaded && !isKybVerified;
  const unknownText = 'No pudimos revisar tu cuenta';

  const items: PanelNavItem[] = [
    { id: 'resumen', label: 'Resumen', icon: Refugio, tint: '#dfece8', to: HOME },
    { id: 'perfil', label: 'Mi perfil', shortLabel: 'Perfil', icon: Persona, tint: '#f6e6c3', to: '/partner/profile', tag: needsProfile && !unknown ? 'Por completar' : undefined },
    {
      id: 'kyb',
      label: 'Verificación',
      icon: Sello,
      tint: '#dbe9ef',
      to: '/partner/kyb',
      locked: needsProfile ? (unknown ? unknownText : 'Falta tu perfil') : undefined,
      tag: needsKyb && !unknown ? 'Pendiente' : undefined,
    },
    {
      id: 'proyectos',
      label: 'Mis proyectos',
      shortLabel: 'Proyectos',
      icon: Brote,
      tint: '#e3edcf',
      to: '/partner/projects',
      locked: needsProfile || needsKyb
        ? (unknown ? unknownText : needsKyb ? 'Falta verificar tu empresa' : 'Falta tu perfil')
        : undefined,
    },
    { id: 'pagos', label: 'Mis pagos', shortLabel: 'Pagos', icon: Comprobante, tint: '#f3ddcc', to: '/partner/payments' },
  ];

  const active = items.find((i) => i.to !== HOME && pathname.startsWith(i.to)) ?? items[0];
  const isHome = active.id === 'resumen';
  const name = profile?.name || user?.name || 'Partner';
  /** En el celular queda a mano el paso que toca; lo bloqueado se ve en «Más». */
  const second = needsProfile ? 'perfil' : needsKyb ? 'kyb' : 'proyectos';
  const canCreate = isProfileComplete && isKybVerified;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <ViewHeaderContext.Provider value={setHeader}>
      <PanelShell
        tone="paper"
        tiles
        groups={[{ items }]}
        activeId={active.id}
        homeTo={HOME}
        onLogout={handleLogout}
        storageKey="partnerSidebarCollapsed"
        bottomIds={['resumen', second, 'pagos']}
        title={isHome ? name : active.label}
        subtitle={isHome ? 'Resumen de tus proyectos' : name}
        actions={header?.actions ?? (isHome && canCreate ? (
          <Link to="/partner/projects/create" className={cx('campo', btn.secondary, 'max-sm:hidden')}>Nuevo proyecto</Link>
        ) : undefined)}
        condensed={header?.condensed}
      >
        <div className="ptr-root campo">
          {isProfileComplete && !isKybVerified && !unknown && !isHome && active.id !== 'kyb' && (
            <p className="m-0 mb-6 flex flex-wrap items-center justify-between gap-3 border-y border-gray-200 py-3 text-base text-gray-700">
              Para crear proyectos falta verificar tu empresa.
              <Link to="/partner/kyb" className={cx(btn.secondary, 'flex-shrink-0')}>Ir a la verificación</Link>
            </p>
          )}
          <Reveal key={pathname}><Outlet /></Reveal>
        </div>
      </PanelShell>
    </ViewHeaderContext.Provider>
  );
};

export default PartnerLayout;
