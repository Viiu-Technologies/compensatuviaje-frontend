import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  FaChartLine,
  FaPlane,
  FaGlobeAmericas,
  FaCertificate,
  FaCubes,
  FaTrophy,
  FaCalculator,
  FaComments,
  FaUserShield,
  FaMapMarkedAlt,
} from 'react-icons/fa';
import PanelShell, { type PanelCondensed, type PanelNavGroup, type PanelNavItem } from '../../../shared/components/panel/PanelShell';
import { useAuth } from '../context/AuthContext';
import { useForceLightTheme } from '../../../shared/utils/useForceLightTheme';
import { useTailwindSpacing } from '../../../shared/utils/useTailwindSpacing';
import { firstName } from '../ui';
import ForestScene from './ForestScene';

interface B2CLayoutProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  headerRightExtra?: React.ReactNode;
  /** Cifra y acción que quedan en el encabezado al bajar. */
  condensed?: PanelCondensed;
  /**
   * El contenido ocupa todo el alto bajo el encabezado, sin márgenes ni ancho
   * máximo (p. ej. el asistente IA, que maneja su propio scroll).
   */
  fullBleed?: boolean;
}

const NAV_GROUPS: PanelNavGroup[] = [
  {
    items: [{ id: 'dashboard', label: 'Resumen', icon: FaChartLine, to: '/b2c/dashboard' }],
  },
  {
    label: 'Tu huella',
    items: [
      { id: 'flights', label: 'Mis viajes', shortLabel: 'Viajes', icon: FaMapMarkedAlt, to: '/b2c/flights' },
      { id: 'calculator', label: 'Calcular CO₂', shortLabel: 'Calcular', icon: FaCalculator, to: '/b2c/calculator' },
    ],
  },
  {
    label: 'Compensación',
    items: [
      { id: 'projects', label: 'Proyectos', icon: FaGlobeAmericas, to: '/b2c/projects' },
      { id: 'certificates', label: 'Certificados', icon: FaCertificate, to: '/b2c/certificates' },
      { id: 'nft-certificates', label: 'Certificados NFT', icon: FaCubes, to: '/b2c/nft-certificates' },
    ],
  },
  {
    label: 'Más',
    items: [
      { id: 'achievements', label: 'Mis logros', icon: FaTrophy, to: '/b2c/achievements' },
      { id: 'assistant', label: 'Asistente IA', icon: FaComments, to: '/b2c/assistant' },
    ],
  },
];

const FOOTER_ITEMS: PanelNavItem[] = [
  { id: 'account', label: 'Mi cuenta y privacidad', icon: FaUserShield, to: '/b2c/cuenta' },
];

const ALL_ITEMS = [...NAV_GROUPS.flatMap((g) => g.items), ...FOOTER_ITEMS];

const B2CLayout: React.FC<B2CLayoutProps> = ({ children, title, subtitle, headerRightExtra, condensed, fullBleed = false }) => {
  const { user, logout } = useAuth();
  // Sin estos dos, el reset global anula los rellenos y en modo oscuro las
  // cifras quedan en blanco sobre fondo blanco.
  useTailwindSpacing();
  useForceLightTheme();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const active = ALL_ITEMS.find((item) => pathname === item.to || pathname.startsWith(`${item.to}/`));
  const name = firstName(user?.nombre, user?.email);

  return (
    <PanelShell
      tone="paper"
      traveler={<FaPlane />}
      scenery={(collapsed) => <ForestScene collapsed={collapsed} userKey={user?.email ?? ''} />}
      groups={NAV_GROUPS}
      footerItems={FOOTER_ITEMS}
      activeId={active?.id}
      homeTo="/b2c/dashboard"
      onLogout={handleLogout}
      storageKey="b2cSidebarCollapsed"
      bottomIds={['dashboard', 'flights', 'calculator']}
      title={title || (name ? `Hola, ${name}` : 'Hola')}
      subtitle={subtitle}
      actions={headerRightExtra}
      condensed={condensed}
      fullBleed={fullBleed}
    >
      {children}
    </PanelShell>
  );
};

export default B2CLayout;
