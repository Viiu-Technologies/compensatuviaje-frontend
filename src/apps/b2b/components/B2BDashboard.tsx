import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useNavigationType, useSearchParams } from 'react-router-dom';
import {
  FaBuilding,
  FaCalculator,
  FaCertificate,
  FaChartLine,
  FaCog,
  FaComments,
  FaFolderOpen,
  FaGlobeAmericas,
  FaPlane,
  FaReceipt,
  FaTrophy,
  FaUsers,
} from 'react-icons/fa';
import { useAuth } from '../../auth/context/AuthContext';
import type { CompanyType } from '../../../types/auth.types';
import PanelShell, { type PanelNavGroup, type PanelNavItem } from '../../../shared/components/panel/PanelShell';
import Reveal from '../../../shared/components/panel/Reveal';
import { useForceLightTheme } from '../../../shared/utils/useForceLightTheme';
import { useTailwindSpacing } from '../../../shared/utils/useTailwindSpacing';
import { ViewHeaderContext, type ViewHeader } from '../../../shared/components/panel/viewHeader';
import Cordillera from './Cordillera';
import './carta.css';
import ViewBoundary from './ViewBoundary';

import ProfileView from './views/ProfileView';
import DashboardPanelView from './views/DashboardPanelView';
import ProjectsView from './views/ProjectsView';
import SettingsView from './views/SettingsView';
import CalculatorView from './views/CalculatorView';
import AssistantView from './views/AssistantView';
import DocumentsView from './views/DocumentsView';
import OrdersView from './views/OrdersView';
import ManifestView from './views/ManifestView';
import CertificatesView from './views/CertificatesView';
import RankingView from './views/RankingView';
import TeamView from './views/TeamView';

const HOME = '/b2b/dashboard';
/** Vistas con mapa: llegan a los bordes y ponen sus propios márgenes. */
const WIDE = ['panel', 'calculadora'];
const tabUrl = (id: string) => (id === 'panel' ? HOME : `${HOME}?tab=${id}`);

const INDUSTRY_LABEL: Record<CompanyType, string> = {
  TRAVEL_AGENCY: 'Aerolíneas y agencias',
  TRANSPORT: 'Rutas y transporte',
  LOGISTICS: 'Cadena logística',
  CORPORATE: 'Viajes corporativos',
  EVENTS: 'Eventos y turismo',
  OTHER: 'Resumen de la empresa',
};

/** Cómo se llama en cada rubro el grupo de huella y compensación. */
const GROUP_LABEL: Record<CompanyType, string> = {
  TRAVEL_AGENCY: 'Vuelos',
  TRANSPORT: 'Rutas',
  LOGISTICS: 'Logística',
  CORPORATE: 'Compensaciones',
  EVENTS: 'Eventos',
  OTHER: 'Compensaciones',
};

const item = (id: string, label: string, icon: PanelNavItem['icon'], extra?: Partial<PanelNavItem>): PanelNavItem => ({
  id,
  label,
  icon,
  to: tabUrl(id),
  ...extra,
});

const SETTINGS = item('cuenta', 'Configuración', FaCog);

/** Primero lo que mueve la huella, en el orden en que se hace; después la empresa. */
const groupsFor = (type: CompanyType): PanelNavGroup[] => [
  { items: [item('panel', 'Resumen', FaChartLine)] },
  {
    label: GROUP_LABEL[type],
    items: [
      // En aerolíneas y agencias el grupo ya se llama «Vuelos».
      item('manifiestos', type === 'TRAVEL_AGENCY' ? 'Manifiestos' : 'Vuelos', FaPlane, { shortLabel: 'Vuelos' }),
      item('calculadora', 'Calculadora', FaCalculator),
      item('proyectos', 'Proyectos', FaGlobeAmericas),
      item('ordenes', 'Órdenes', FaReceipt),
      item('certificados', 'Certificados', FaCertificate),
    ],
  },
  {
    label: 'Mi empresa',
    items: [
      item('equipo', 'Equipo', FaUsers),
      item('documentos', 'Documentos', FaFolderOpen),
      item('dashboard', 'Perfil', FaBuilding),
      item('ranking', 'Ranking', FaTrophy),
      item('asistente', 'Asistente', FaComments, { tag: 'Pronto' }),
    ],
  },
];

/** Panel de empresas. La pestaña vive en ?tab=, así que se puede recargar o compartir. */
const B2BDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  useForceLightTheme();
  useTailwindSpacing();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const [params] = useSearchParams();
  const [header, setHeader] = useState<ViewHeader | null>(null);

  const companyType: CompanyType =
    user?.companyType && user.companyType in GROUP_LABEL ? (user.companyType as CompanyType) : 'OTHER';
  const groups = groupsFor(companyType);
  const allItems = [...groups.flatMap((g) => g.items), SETTINGS];
  const active = allItems.find((i) => i.id === params.get('tab')) ?? allItems[0];
  const activeTab = active.id;

  // Al volver atrás, el navegador restaura la posición.
  const shownTab = useRef(activeTab);
  useEffect(() => {
    if (shownTab.current === activeTab) return;
    shownTab.current = activeTab;
    if (navigationType !== 'POP') window.scrollTo({ top: 0 });
  }, [activeTab, navigationType]);

  const goTo = (id: string) => navigate(tabUrl(id));

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const renderView = () => {
    switch (activeTab) {
      case 'dashboard': return <ProfileView onNavigate={goTo} />;
      case 'documentos': return <DocumentsView />;
      case 'equipo': return <TeamView />;
      case 'proyectos': return <ProjectsView onNavigateToOrders={() => goTo('ordenes')} />;
      case 'ordenes': return <OrdersView onNavigate={goTo} />;
      case 'certificados': return <CertificatesView onNavigate={goTo} />;
      case 'manifiestos': return <ManifestView onNavigate={goTo} />;
      case 'calculadora': return <CalculatorView onNavigate={goTo} />;
      case 'asistente': return <AssistantView onNavigate={goTo} />;
      case 'ranking': return <RankingView />;
      case 'cuenta': return <SettingsView />;
      default: return <DashboardPanelView />;
    }
  };

  return (
    <ViewHeaderContext.Provider value={setHeader}>
      <PanelShell
        tone="paper"
        traveler={<FaPlane />}
        scenery={(collapsed) => <Cordillera collapsed={collapsed} userKey={user?.email ?? ''} section={activeTab} />}
        wide={WIDE.includes(activeTab)}
        groups={groups}
        footerItems={[SETTINGS]}
        activeId={activeTab}
        homeTo={HOME}
        onLogout={handleLogout}
        storageKey="b2bSidebarCollapsed"
        bottomIds={['panel', 'manifiestos', 'proyectos']}
        title={activeTab === 'panel' ? user?.companyName || 'Resumen' : active.label}
        subtitle={activeTab === 'panel' ? INDUSTRY_LABEL[companyType] : user?.companyName}
        actions={header?.actions}
        condensed={header?.condensed}
      >
        <div className="carta-panel">
          <ViewBoundary resetKey={activeTab}>
            {WIDE.includes(activeTab) ? renderView() : <Reveal key={activeTab}>{renderView()}</Reveal>}
          </ViewBoundary>
        </div>
      </PanelShell>
    </ViewHeaderContext.Provider>
  );
};

export default B2BDashboard;
