import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import SuperAdminDashboard from '../pages/SuperAdminDashboard';
import EmpresasPage from '../pages/EmpresasPage';
import EmpresaDetailPage from '../pages/EmpresaDetailPage';
import UsuariosB2CPage from '../pages/UsuariosB2CPage';
import UsuarioB2CDetailPage from '../pages/UsuarioB2CDetailPage';
import ProyectosPage from '../pages/ProyectosPage';
import ReportesPage from '../pages/ReportesPage';
import VerificationPage from '../pages/VerificationPage';
import PartnersPage from '../pages/PartnersPage';
import PartnerDetailPage from '../pages/PartnerDetailPage';
import ProjectsReviewPage from '../pages/ProjectsReviewPage';
import MonthlyEvidenceReviewPage from '../pages/MonthlyEvidenceReviewPage';
import AdminProjectDetailPage from '../pages/AdminProjectDetailPage';
import AdminNFTDashboard from '../pages/AdminNFTDashboard';
import AIEvaluationsPage from '../pages/AIEvaluationsPage';
import AIKybDetailPage from '../pages/AIKybDetailPage';
import AICertDetailPage from '../pages/AICertDetailPage';
import SettingsPage from '../pages/SettingsPage';
import OrdenesB2BPage from '../pages/OrdenesB2BPage';
import PilotoPage from '../pages/PilotoPage';
import FinanzasPage from '../pages/FinanzasPage';
import NewsQueuePage from '../pages/NewsQueuePage';
import NewsHealthPage from '../pages/NewsHealthPage';
import NewsArticleDetailPage from '../pages/NewsArticleDetailPage';
import NewsCampaignsPage from '../pages/NewsCampaignsPage';
import NewsSubscribersPage from '../pages/NewsSubscribersPage';
import NewsSourcesPage from '../pages/NewsSourcesPage';
import RegistroAccesosPage from '../pages/RegistroAccesosPage';

const AdminRoutes = () => {
  return (
    <Routes>
      <Route element={<AdminLayout />}>
        {/* Dashboard Principal SuperAdmin */}
        <Route path="" element={<SuperAdminDashboard />} />
        <Route path="dashboard" element={<SuperAdminDashboard />} />

        {/* Gestión de Empresas B2B */}
        <Route path="empresas" element={<EmpresasPage />} />
        <Route path="empresas/:id" element={<EmpresaDetailPage />} />

        {/* Gestión de Usuarios B2C */}
        <Route path="usuarios-b2c" element={<UsuariosB2CPage />} />
        <Route path="usuarios-b2c/:id" element={<UsuarioB2CDetailPage />} />

        {/* Gestión de Impact Partners */}
        <Route path="partners" element={<PartnersPage />} />
        <Route path="partners/:id" element={<PartnerDetailPage />} />

        {/* Validaciones IA (KYB only - project evaluations are in Cabina de Control) */}
        <Route path="partners/evaluations" element={<Navigate to="/admin/proyectos-revision" replace />} />
        <Route path="partners/evaluations/:id" element={<AICertDetailPage />} />
        <Route path="partners/kyb-evaluations" element={<AIEvaluationsPage />} />
        <Route path="partners/kyb-evaluations/:id" element={<AIKybDetailPage />} />

        {/* Revisión de Proyectos ESG (pendientes) */}
        <Route path="proyectos-revision" element={<ProjectsReviewPage />} />

        {/* Gestión de Proyectos ESG */}
        <Route path="proyectos" element={<ProyectosPage />} />
        <Route path="proyectos/:id" element={<AdminProjectDetailPage />} />
        <Route path="proyectos/:id/evidence" element={<MonthlyEvidenceReviewPage />} />

        {/* Módulo de noticias: cola de revisión y salud */}
        <Route path="noticias" element={<NewsQueuePage />} />
        {/* /salud y /boletin van ANTES que /:id, o el id capturaria esas rutas */}
        <Route path="noticias/salud" element={<NewsHealthPage />} />
        <Route path="noticias/boletin" element={<NewsCampaignsPage />} />
        <Route path="noticias/suscriptores" element={<NewsSubscribersPage />} />
        <Route path="noticias/fuentes" element={<NewsSourcesPage />} />
        <Route path="noticias/:id" element={<NewsArticleDetailPage />} />

        {/* Ley 21.719: quién consultó datos personales */}
        <Route path="registro-accesos" element={<RegistroAccesosPage />} />

        {/* Reportes y Exportación */}
        <Route path="reportes" element={<ReportesPage />} />

        {/* Verificación de Compensaciones */}
        <Route path="verificacion" element={<VerificationPage />} />

        {/* NFT Blockchain Management */}
        <Route path="nft-blockchain" element={<AdminNFTDashboard />} />

        {/* Órdenes B2B */}
        <Route path="ordenes-b2b" element={<OrdenesB2BPage />} />

        {/* Piloto de empresas: acceso a la app de prueba, reportes y diagnósticos */}
        <Route path="piloto" element={<PilotoPage />} />

        {/* Fondo y liquidaciones a partners */}
        <Route path="finanzas" element={<FinanzasPage />} />

        {/* Platform Settings */}
        <Route path="settings" element={<SettingsPage />} />

        {/* Redirección legacy */}
        <Route path="verification" element={<Navigate to="/admin/verificacion" replace />} />
      </Route>
    </Routes>
  );
};

export default AdminRoutes;
