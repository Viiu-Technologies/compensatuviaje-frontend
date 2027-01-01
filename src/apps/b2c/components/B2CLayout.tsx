import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import PanelShell, { type PanelCondensed, type PanelNavGroup } from '../../../shared/components/panel/PanelShell';
import { useAuth } from '../context/AuthContext';
import { useForceLightTheme } from '../../../shared/utils/useForceLightTheme';
import { useTailwindSpacing } from '../../../shared/utils/useTailwindSpacing';
import { firstName } from '../ui';
import { Calculadora, Certificado, Conversacion, Copa } from '../../../shared/components/panel/dibujos';
import { Arbol, Bloques, Maleta, Pasaporte, Ventanilla } from './dibujos';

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

const AGUA = '#dfece8';
const CIELO = '#dbe9ef';
const HOJA = '#e3edcf';
const TRIGO = '#f6e6c3';
const ARCILLA = '#f3ddcc';

const NAV_GROUPS: PanelNavGroup[] = [
  {
    label: 'Tu huella',
    items: [
      { id: 'dashboard', label: 'Resumen', icon: Ventanilla, tint: CIELO, to: '/b2c/dashboard' },
      { id: 'flights', label: 'Mis viajes', shortLabel: 'Viajes', icon: Maleta, tint: ARCILLA, to: '/b2c/flights' },
      { id: 'calculator', label: 'Calcular CO₂', shortLabel: 'Calcular', icon: Calculadora, tint: CIELO, to: '/b2c/calculator' },
    ],
  },
  {
    label: 'Compensación',
    items: [
      { id: 'projects', label: 'Proyectos', icon: Arbol, tint: HOJA, to: '/b2c/projects' },
      { id: 'certificates', label: 'Certificados', icon: Certificado, tint: TRIGO, to: '/b2c/certificates' },
      { id: 'nft-certificates', label: 'Certificados NFT', icon: Bloques, tint: CIELO, to: '/b2c/nft-certificates' },
      { id: 'achievements', label: 'Mis logros', icon: Copa, tint: TRIGO, to: '/b2c/achievements' },
    ],
  },
  {
    label: 'Ayuda y cuenta',
    items: [
      { id: 'assistant', label: 'Asistente IA', icon: Conversacion, tint: AGUA, to: '/b2c/assistant' },
      { id: 'account', label: 'Mi cuenta y privacidad', icon: Pasaporte, tint: CIELO, to: '/b2c/cuenta' },
    ],
  },
];

const ALL_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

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
      tiles="pairs"
      groups={NAV_GROUPS}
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
