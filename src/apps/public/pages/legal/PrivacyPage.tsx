import React from 'react';
import { Link } from 'react-router-dom';
import LegalLayout, { type LegalSection } from '../../components/legal/LegalLayout';
import { LEGAL, LEGAL_ROUTES, OWNER_NAME } from '../../../../shared/config/legal';
import { PUBLIC_SEO } from '../../../../shared/config/publicSeo';

// Proveedores que tratan datos por cuenta de CompensaTuViaje. Mantener
// sincronizado con las integraciones reales del backend.
const PROCESSORS = [
  { name: 'Supabase', purpose: 'Autenticación e inicio de sesión (correo electrónico, Google y Apple)', location: 'Estados Unidos' },
  { name: 'Apple (Sign in with Apple)', purpose: 'Inicio de sesión y verificación de identidad en la app iOS', location: 'Estados Unidos' },
  { name: 'Hostinger', purpose: 'Servidor donde funcionan el sitio web, la aplicación y la base de datos', location: 'Estados Unidos' },
  { name: 'Cloudflare', purpose: 'Conexión segura y protección del sitio (DNS, cifrado y filtrado de tráfico)', location: 'Global' },
  { name: 'Cloudflare R2', purpose: 'Almacenamiento de archivos y de los respaldos cifrados de la base de datos', location: 'Estados Unidos / global' },
  { name: 'Resend y proveedor SMTP', purpose: 'Envío de correos transaccionales y newsletter', location: 'Estados Unidos' },
  { name: 'Transbank (Webpay)', purpose: 'Procesamiento de pagos', location: 'Chile' },
  { name: 'Google (Gemini)', purpose: 'Análisis automatizado de documentos de Aliados y Empresas', location: 'Estados Unidos' },
  { name: 'Telegram', purpose: 'Notificaciones internas a nuestro equipo sobre solicitudes de Aliados', location: 'Global' },
  { name: 'Pinata (IPFS) y red Polygon', purpose: 'Registro público de Certificados', location: 'Red descentralizada' },
];

const sections: LegalSection[] = [
  {
    id: 'responsable',
    title: 'Responsable del tratamiento',
    body: (
      <p>
        El responsable de tus datos personales es <strong>{OWNER_NAME}</strong>
        {LEGAL.rut && <>, RUT {LEGAL.rut}</>}
        {LEGAL.address && <>, con domicilio en {LEGAL.address}</>}. Para cualquier consulta sobre privacidad
        escríbenos a <a href={`mailto:${LEGAL.emails.privacy}`}>{LEGAL.emails.privacy}</a>.
      </p>
    ),
  },
  {
    id: 'datos',
    title: 'Qué datos tratamos',
    body: (
      <ul>
        <li>
          <strong>Cuenta:</strong> nombre, correo electrónico (o dirección privada reenviada si eliges{' '}
          <em>«Ocultar mi correo»</em> con Apple), contraseña cifrada o identificador de inicio de sesión con
          Google o Sign in with Apple, y preferencias.
        </li>
        <li>
          <strong>Viajes y cálculos:</strong> origen, destino, fechas, medio de transporte (aéreo o
          terrestre), distancia, duración, pasajeros y emisiones calculadas.
        </li>
        <li>
          <strong>Ubicación, movimiento y recorridos terrestres (app móvil Android e iOS):</strong> cuando
          inicias voluntariamente el registro de un trayecto y autorizas los permisos en tu dispositivo,
          recolectamos puntos de ubicación GPS (latitud, longitud, precisión, velocidad, altitud y marca
          de tiempo), coordenadas de inicio y término, distancia recorrida, modo de transporte terrestre
          (por ejemplo, bus, automóvil, bicicleta o caminata), motivo del viaje y, cuando corresponda, la
          actividad de movimiento detectada por el dispositivo para calcular la distancia y las emisiones
          del desplazamiento.
        </li>
        <li><strong>Empresas:</strong> razón social, RUT, giro, datos de facturación, datos de contacto del representante y de los usuarios que la empresa invite.</li>
        <li><strong>Aliados:</strong> datos del titular del proyecto y la documentación que suban para su verificación.</li>
        <li><strong>Pagos:</strong> monto, fecha, estado y código de autorización. <strong>No recibimos ni guardamos los datos de tu tarjeta</strong>; los procesa Transbank.</li>
        <li><strong>Comunicaciones:</strong> mensajes que nos envías por formularios o correo, y tu suscripción al newsletter.</li>
        <li>
          <strong>Datos técnicos:</strong> dirección IP, navegador o versión de la aplicación móvil (Android e
          iOS), sistema operativo y registros de actividad necesarios para la seguridad y funcionamiento del
          servicio.
        </li>
      </ul>
    ),
  },
  {
    id: 'finalidades',
    title: 'Para qué los usamos y con qué base legal',
    body: (
      <div className="lgl-table-wrap">
        <table className="lgl-table">
          <thead>
            <tr><th>Finalidad</th><th>Base de licitud</th></tr>
          </thead>
          <tbody>
            <tr><td>Crear tu cuenta, calcular tu huella, procesar tu compra y emitir tu Certificado</td><td>Ejecución del contrato</td></tr>
            <tr><td>Medir distancias y modos de transporte terrestre en la app móvil (Android e iOS)</td><td>Ejecución del contrato y permisos otorgados en el dispositivo</td></tr>
            <tr><td>Emitir boletas o facturas y llevar la contabilidad</td><td>Obligación legal</td></tr>
            <tr><td>Verificar a Empresas y Aliados y prevenir fraude</td><td>Interés legítimo</td></tr>
            <tr><td>Responder consultas y brindar soporte técnico web y móvil</td><td>Ejecución del contrato o interés legítimo</td></tr>
            <tr><td>Enviarte el newsletter y novedades</td><td>Consentimiento (puedes retirarlo en cualquier correo)</td></tr>
            <tr><td>Enviar, por única vez, a quienes ya tenían cuenta al 22 de diciembre de 2026, un correo con el resumen de su huella de viajes y una invitación a suscribirse al newsletter</td><td>Interés legítimo (ver «Invitación única al newsletter»)</td></tr>
            <tr><td>Mostrar tu perfil público de impacto</td><td>Consentimiento (solo si lo activas)</td></tr>
          </tbody>
        </table>
      </div>
    ),
  },
  {
    id: 'invitacion',
    title: 'Invitación única al newsletter',
    body: (
      <>
        <p>
          Hasta el 22 de diciembre de 2026 el registro no preguntaba si querías recibir nuestro newsletter.
          Por eso, a quienes ya tenían cuenta en esa fecha les enviamos <strong>un solo correo</strong> con el
          resumen de la huella de viajes de su cuenta y una invitación a suscribirse.
        </p>
        <ul>
          <li>Solo recibirás el newsletter si confirmas la suscripción con el enlace del correo.</li>
          <li>
            Si no confirmas, no te volveremos a invitar por correo. Guardamos únicamente el registro de que te
            invitamos, para no escribirte de nuevo, y se borra si eliminas tu cuenta.
          </li>
          <li>
            Puedes oponerte a este correo desde el enlace para darte de baja que incluye, o escribiendo a{' '}
            <a href={`mailto:${LEGAL.emails.privacy}`}>{LEGAL.emails.privacy}</a>.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'terceros',
    title: 'Con quién compartimos datos',
    body: (
      <>
        <p>
          No vendemos tus datos. Los compartimos solo con proveedores que nos prestan servicios y que
          los tratan por nuestra cuenta, bajo obligaciones de confidencialidad y seguridad:
        </p>
        <div className="lgl-table-wrap">
          <table className="lgl-table">
            <thead>
              <tr><th>Proveedor</th><th>Uso</th><th>Ubicación</th></tr>
            </thead>
            <tbody>
              {PROCESSORS.map((p) => (
                <tr key={p.name}><td>{p.name}</td><td>{p.purpose}</td><td>{p.location}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          También compartimos con el Aliado del proyecto que elijas la información agregada de la
          Compensación (volumen y fecha), sin tus datos de contacto. Podemos entregar datos a
          autoridades cuando la ley lo exija.
        </p>
      </>
    ),
  },
  {
    id: 'transferencias',
    title: 'Transferencias internacionales',
    body: (
      <p>
        Varios de nuestros proveedores están fuera de Chile, principalmente en Estados Unidos. En
        esos casos exigimos contractualmente un nivel de protección adecuado y usamos proveedores que
        aplican medidas de seguridad reconocidas internacionalmente.
      </p>
    ),
  },
  {
    id: 'blockchain',
    title: 'Registro público de Certificados',
    body: (
      <>
        <p className="lgl-callout">
          Cada Certificado se registra en IPFS y en la red pública Polygon para que pueda verificarse
          sin depender de nosotros. <strong>Ese registro es permanente: no puede modificarse ni
          eliminarse</strong>, ni siquiera si cierras tu cuenta.
        </p>
        <p>
          El registro público incluye el identificador de la Compensación, las toneladas de CO₂, el
          proyecto y su país, el tipo de viaje y, cuando corresponde, el origen, el destino y la fecha
          del viaje. <strong>No incluye tu nombre, correo ni RUT.</strong> La relación entre un
          Certificado y tu identidad solo existe en nuestra base de datos, donde sí puedes pedir su
          eliminación.
        </p>
      </>
    ),
  },
  {
    id: 'ubicacion',
    title: 'Ubicación GPS y movimiento en la app móvil (Android e iOS)',
    body: (
      <>
        <p>
          La aplicación móvil de {LEGAL.brand} para <strong>Android e iOS</strong> utiliza permisos de{' '}
          <strong>ubicación (GPS)</strong> y de <strong>actividad física o movimiento</strong> únicamente
          cuando inicias el registro de un desplazamiento terrestre, con el fin de calcular la distancia
          recorrida y asociarla al modo de transporte correspondiente.
        </p>
        <p>
          No vendemos tu ubicación ni la compartimos con fines publicitarios. Puedes administrar o revocar
          estos permisos en cualquier momento desde los <strong>Ajustes</strong> de tu dispositivo Android o
          iOS (si los desactivas, podrás seguir usando la calculadora manual, pero no medir recorridos
          terrestres mediante GPS).
        </p>
      </>
    ),
  },
  {
    id: 'perfil',
    title: 'Perfil público de impacto',
    body: (
      <p>
        Puedes activar un perfil público que muestra tu impacto acumulado. Está desactivado por
        defecto; puedes activarlo o desactivarlo cuando quieras desde tu cuenta y, al desactivarlo,
        deja de estar accesible.
      </p>
    ),
  },
  {
    id: 'automatizadas',
    title: 'Evaluaciones automatizadas',
    body: (
      <p>
        Usamos inteligencia artificial para hacer una primera revisión de la documentación que envían
        Aliados y Empresas. Esa revisión no decide por sí sola: la aprobación final la hace una
        persona de nuestro equipo, y puedes pedir que se revise manualmente cualquier resultado.
      </p>
    ),
  },
  {
    id: 'conservacion',
    title: 'Cuánto tiempo guardamos los datos',
    body: (
      <ul>
        <li>
          Datos de cuenta y perfil: mientras la cuenta esté activa. Al eliminarla desde la web o la app se borran o
          anonimizan de inmediato (o en un máximo de 30 días corridos si lo solicitas por web o correo).
        </li>
        <li>Datos de compras, pagos y documentos tributarios: 6 años, por obligación tributaria.</li>
        <li>Newsletter: hasta que te des de baja. Si te invitamos y no confirmaste, solo el registro de la invitación, mientras tengas cuenta.</li>
        <li>Registros técnicos y de seguridad: hasta 12 meses.</li>
        <li>Respaldos de la base de datos: 30 días. Los datos eliminados desaparecen de los respaldos al cumplirse ese plazo.</li>
      </ul>
    ),
  },
  {
    id: 'derechos',
    title: 'Tus derechos',
    body: (
      <>
        <p>
          Puedes ejercer tus derechos de <strong>acceso, rectificación, supresión, oposición,
          portabilidad y bloqueo</strong> de tus datos, y retirar tu consentimiento en cualquier
          momento. El ejercicio de estos derechos es gratuito.
        </p>
        <ul>
          <li>
            <strong>Acceso y portabilidad:</strong> desde la web, en{' '}
            <Link to="/b2c/cuenta">Mi cuenta y privacidad</Link>, puedes descargar al instante un archivo
            (formato JSON, legible y reutilizable) con tu perfil, cálculos, viajes, certificados, pagos,
            insignias y suscripción al newsletter.
          </li>
          <li>
            <strong>Supresión:</strong> puedes eliminar tu cuenta desde la misma página o desde la app
            móvil (ver más abajo).
          </li>
          <li>
            <strong>Rectificación, oposición, bloqueo y cualquier otra solicitud:</strong> escríbenos a{' '}
            <a href={`mailto:${LEGAL.emails.privacy}`}>{LEGAL.emails.privacy}</a> desde el correo asociado
            a tu cuenta.
          </li>
        </ul>
        <p>
          Responderemos dentro de 30 días corridos, plazo que podremos extender una vez por igual
          período si la solicitud es compleja, informándote el motivo. Si no quedas conforme, puedes
          reclamar ante la Agencia de Protección de Datos Personales.
        </p>
      </>
    ),
  },
  {
    id: 'eliminacion',
    title: 'Eliminación de cuenta y datos (Web, Android e iOS)',
    body: (
      <>
        <p>
          Puedes eliminar tu cuenta en cualquier momento desde la web, en{' '}
          <Link to="/b2c/cuenta">Mi cuenta y privacidad</Link>, o desde la aplicación móvil (Android o iOS)
          en la opción <strong>Eliminar cuenta</strong>. Si iniciaste sesión con Apple, la eliminación debe
          hacerse desde la app de iOS, que te pedirá reconfirmar con tu Apple ID para revocar de forma segura
          la autorización asociada; si no tienes la app, escríbenos y la eliminamos por ti.
        </p>
        <p>
          También puedes solicitar el borrado sin necesidad de abrir la app desde nuestra página pública de{' '}
          <Link to="/eliminar-cuenta">Eliminación de cuenta</Link>, escribiendo a{' '}
          <a href={`mailto:${LEGAL.emails.privacy}`}>{LEGAL.emails.privacy}</a> desde la dirección
          registrada o en <Link to="/soporte#eliminar-cuenta">Soporte</Link>.
        </p>
        <p>
          Al confirmar la eliminación, cerramos tu acceso en autenticación, revocamos los tokens vinculados y
          eliminamos o anonimizamos tu perfil, viajes guardados, rutas GPS, historial no compensado, insignias,
          suscripción al newsletter y la imagen de tu perfil para compartir. Por
          excepción legal, debemos conservar los comprobantes tributarios cuando existan compras registradas
          (6 años), registros técnicos hasta 12 meses, y el registro público de Certificados emitidos en
          Polygon permanece sin tu nombre, correo ni RUT.
        </p>
      </>
    ),
  },
  {
    id: 'seguridad',
    title: 'Seguridad',
    body: (
      <p>
        Usamos conexiones cifradas (HTTPS), contraseñas almacenadas con hash, control de acceso por
        roles y respaldos diarios guardados en almacenamiento privado. Los documentos de verificación de
        Empresas y Aliados se guardan en un almacenamiento sin acceso público y solo se abren mediante
        enlaces temporales para el personal autorizado. Las herramientas internas de operación
        (servidores, registros y monitoreo) solo son accesibles para nuestro equipo, con verificación de
        identidad. Si ocurre una vulneración de seguridad que
        afecte tus datos, te informaremos a ti y a la autoridad según lo exija la ley.
      </p>
    ),
  },
  {
    id: 'menores',
    title: 'Menores de edad',
    body: (
      <p>
        La plataforma no está dirigida a menores de 18 años y no recolectamos sus datos de forma
        intencional. Si detectamos una cuenta de un menor, la eliminaremos.
      </p>
    ),
  },
  {
    id: 'cookies',
    title: 'Cookies y almacenamiento local',
    body: (
      <p>
        Solo usamos almacenamiento técnico necesario para que el sitio funcione. El detalle está en
        la <Link to={LEGAL_ROUTES.cookies}>Política de Cookies</Link>.
      </p>
    ),
  },
  {
    id: 'cambios',
    title: 'Cambios a esta política',
    body: (
      <p>
        Si cambiamos esta política publicaremos la nueva versión aquí con su fecha y, si el cambio es
        relevante, te avisaremos por correo.
      </p>
    ),
  },
];

const PrivacyPage: React.FC = () => (
  <LegalLayout
    title={PUBLIC_SEO[LEGAL_ROUTES.privacy].title}
    description={PUBLIC_SEO[LEGAL_ROUTES.privacy].description}
    path={LEGAL_ROUTES.privacy}
    lastUpdated="22 de diciembre de 2026"
    intro={
      <p>
        Esta política explica cómo tratamos los datos personales de quienes usan la plataforma web y la
        aplicación móvil (Android e iOS) de {LEGAL.brand}, de acuerdo con la Ley N° 19.628 sobre protección
        de la vida privada y la Ley N° 21.719.
      </p>
    }
    sections={sections}
  />
);

export default PrivacyPage;
