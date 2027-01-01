import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../auth/context/AuthContext';
import api from '../../../../shared/services/api';
import { getMyCertificates, type B2BCertificate } from '../../services/certificatesService';
import { getMyOrders, type B2BOrder } from '../../services/ordersService';
import { getUserProfile, type UserProfile } from '../../services/profileService';
import { btn, ErrorState, fmtDate, Skeleton } from '../../ui';
import SectionIndex, { type IndexedSection } from '../SectionIndex';
import { plural, tab, tco2 } from '../viewKit';

interface Company {
  razonSocial?: string;
  nombreComercial?: string;
  rut?: string;
  giroSii?: string;
  direccion?: string;
  phone?: string;
}

const ROLE_LABEL: Record<string, string> = {
  COMPANY_ADMIN: 'Administrador',
  COMPANY_USER: 'Usuario',
  COMPANY_VIEWER: 'Solo lectura',
};

const Facts: React.FC<{ rows: [string, React.ReactNode][] }> = ({ rows }) => (
  <dl className="m-0 divide-y divide-gray-200 border-t border-gray-200 text-sm">
    {rows.map(([label, value]) => (
      <div key={label} className="grid gap-1 py-3.5 sm:grid-cols-[12rem_1fr] sm:gap-4">
        <dt className="text-gray-600">{label}</dt>
        <dd className="m-0 font-medium text-gray-900 tabular-nums [overflow-wrap:anywhere]">{value || <span className="font-normal text-gray-600">Sin completar</span>}</dd>
      </div>
    ))}
  </dl>
);

const ProfileView: React.FC<{ onNavigate?: (tab: string) => void }> = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [certificates, setCertificates] = useState<B2BCertificate[] | null>(null);
  const [orders, setOrders] = useState<B2BOrder[] | null>(null);

  const load = async () => {
    setLoading(true);
    setFailed(false);
    const [p, c, ce, o] = await Promise.allSettled([getUserProfile(), api.get('/b2b/company') as Promise<any>, getMyCertificates(), getMyOrders()]);
    const prof = p.status === 'fulfilled' ? p.value : null;
    setProfile(prof);
    setCompany(c.status === 'fulfilled' && c.value?.success ? c.value.data : null);
    setCertificates(ce.status === 'fulfilled' ? ce.value.certificates : null);
    setOrders(o.status === 'fulfilled' ? o.value.orders : null);
    setFailed(!prof && !user);
    setLoading(false);
  };
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col gap-5" aria-busy="true">
        <p className="sr-only" role="status">Cargando tu perfil</p>
        <Skeleton className="h-16 max-w-md" />
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    );
  }
  if (failed) return <ErrorState title="No pudimos cargar tu perfil" onRetry={load} />;

  const name = profile?.name || user?.name || '';
  const email = profile?.email || user?.email || '';
  const role = profile?.role || user?.role || '';
  const companyName = company?.nombreComercial || company?.razonSocial || profile?.company?.razonSocial || user?.companyName || '';
  const issued = (certificates ?? []).filter((c) => c.status === 'issued');
  const tons = issued.reduce((acc, c) => acc + (Number(c.tonsCompensated) || 0), 0);
  const approved = (orders ?? []).filter((o) => o.status === 'approved').length;
  const link = 'font-semibold text-brand-700 underline underline-offset-4';

  const sections: IndexedSection[] = [
    {
      id: 'perfil-persona',
      label: 'Tus datos',
      title: 'Tus datos',
      content: (
        <Facts
          rows={[
            ['Nombre', name],
            ['Email', email],
            ['Teléfono', profile?.phone],
            ['Permiso', ROLE_LABEL[role] || role],
            ...(profile?.createdAt ? [['En la plataforma desde', fmtDate(profile.createdAt, 'long')] as [string, string]] : []),
          ]}
        />
      ),
    },
    {
      id: 'perfil-empresa',
      label: 'Empresa',
      title: 'Tu empresa',
      content: company ? (
        <Facts
          rows={[
            ['Razón social', company.razonSocial || companyName],
            ['Nombre comercial', company.nombreComercial],
            ['RUT', company.rut || profile?.company?.rut],
            ['Giro', company.giroSii],
            ['Dirección', company.direccion],
            ['Teléfono', company.phone],
          ]}
        />
      ) : (
        <p role="alert" className="m-0 text-sm text-gray-700">
          No pudimos cargar los datos de la empresa. <button type="button" onClick={load} className={btn.ghost}>Reintentar</button>
        </p>
      ),
    },
    {
      id: 'perfil-compensaciones',
      label: 'Compensaciones',
      title: 'Lo que ha compensado tu empresa',
      content: (
        <Facts
          rows={[
            ['Toneladas', certificates ? `${tco2(tons)}, según tus certificados` : 'No pudimos cargarlas'],
            ['Certificados', certificates ? <>{plural(issued.length, 'emitido', 'emitidos')}. <Link to={tab('certificados')} className={link}>Ver certificados</Link></> : 'No pudimos cargarlos'],
            ['Órdenes', orders ? <>{plural(approved, 'aprobada', 'aprobadas')} de {orders.length}. <Link to={tab('ordenes')} className={link}>Ver órdenes</Link></> : 'No pudimos cargarlas'],
          ]}
        />
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0">
          <h2 className="m-0 text-2xl font-semibold leading-tight text-gray-900 [overflow-wrap:anywhere] sm:text-3xl">{name || email}</h2>
          <p className="m-0 mt-2 text-base text-gray-600">{[ROLE_LABEL[role], companyName].filter(Boolean).join(' en ')}</p>
        </div>
        <Link to={tab('cuenta')} className={btn.primary}>Editar datos</Link>
      </div>
      <SectionIndex label="Secciones de tu perfil" sections={sections} />
    </div>
  );
};

export default ProfileView;
