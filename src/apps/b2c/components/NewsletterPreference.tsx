import React, { useEffect, useId, useState } from 'react';
import { FaEnvelopeOpenText } from 'react-icons/fa';
import { Card, CardHeader, btn, cx } from '../ui';
import { getNewsletterPreference, setNewsletterPreference, type NewsletterPreference } from '../services/b2cApi';

/**
 * El boletín desde la cuenta.
 *
 * El registro es solo con Google o Apple, así que no hay formulario donde poner
 * la casilla: se pregunta una vez en el panel (NewsletterPrompt) y después se
 * cambia en Mi cuenta (NewsletterSetting). La casilla parte sin marcar: el
 * permiso tiene que ser un acto de la persona (Ley 21.719).
 *
 * El texto debe coincidir con CONSENT_TEXT del backend, que lo guarda como prueba.
 */
const CONSENT = 'Quiero recibir el boletín semanal sobre huella de carbono y sostenibilidad.';
const CONSENT_NOTE = 'Llega los lunes; puedes darte de baja cuando quieras.';
const BLOCKED = 'Tu correo no puede recibir el boletín porque los envíos anteriores rebotaron. Escríbenos si quieres revisarlo.';

function usePreference() {
  const [pref, setPref] = useState<NewsletterPreference | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    getNewsletterPreference()
      .then((p) => alive && setPref(p))
      .catch(() => alive && setFailed(true));
    return () => { alive = false; };
  }, []);
  return { pref, setPref, failed };
}

export const NewsletterPrompt: React.FC = () => {
  const { pref, setPref } = usePreference();
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<boolean | null>(null);
  const id = useId();

  if (done) {
    return (
      <Card>
        <p role="status" className="m-0 text-sm text-brand-800">
          <b>Listo.</b> Te llegará el boletín los lunes. Puedes desactivarlo cuando quieras en Mi cuenta.
        </p>
      </Card>
    );
  }
  if (!pref || pref.prompted || !pref.canSubscribe) return null;

  const save = async (subscribe: boolean) => {
    setSaving(true);
    setError(null);
    try {
      const next = await setNewsletterPreference(subscribe);
      if (subscribe) setDone(true);
      setPref(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar. Intenta de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader icon={FaEnvelopeOpenText} title="¿Te mandamos el boletín?" subtitle="Lo más importante de la semana sobre emisiones, en un correo corto." />
      <label htmlFor={id} className="flex items-start gap-3 text-sm text-gray-800 cursor-pointer">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => setChecked(e.target.checked)}
          disabled={saving}
          className="mt-0.5 h-4 w-4 accent-brand-900"
        />
        <span>
          <b>{CONSENT}</b> <span className="text-gray-500">{CONSENT_NOTE}</span>
        </span>
      </label>
      <div className="flex flex-wrap gap-2 mt-4">
        <button type="button" className={btn.primary} onClick={() => save(checked)} disabled={saving}>
          {saving ? 'Guardando…' : 'Guardar'}
        </button>
        <button type="button" className={btn.ghost} onClick={() => save(false)} disabled={saving}>
          Ahora no
        </button>
      </div>
      {error && <p role="alert" className="text-sm text-rose-700 mt-3 mb-0">{error}</p>}
    </Card>
  );
};

export const NewsletterSetting: React.FC = () => {
  const { pref, setPref, failed } = usePreference();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const on = Boolean(pref?.subscribed);
  const blocked = pref ? !pref.canSubscribe : false;

  const toggle = async () => {
    if (!pref) return;
    setSaving(true);
    setError(null);
    try {
      setPref(await setNewsletterPreference(!on));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar. Intenta de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader icon={FaEnvelopeOpenText} title="Boletín semanal" subtitle="Un correo los lunes sobre huella de carbono y sostenibilidad" />
      <div className="flex items-center justify-between gap-4">
        <span id="newsletter-switch-label" className="text-sm text-gray-800">Recibir el boletín</span>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby="newsletter-switch-label"
          onClick={toggle}
          disabled={!pref || saving || (blocked && !on)}
          className="inline-flex h-11 w-14 flex-shrink-0 items-center justify-center border-0 bg-transparent p-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span
            className={cx(
              'relative inline-flex h-6 w-11 items-center rounded-full border',
              on ? 'bg-brand-900 border-brand-900' : 'bg-gray-400 border-gray-400',
            )}
          >
            <span className={cx('inline-block h-5 w-5 rounded-full bg-white transition-transform', on ? 'translate-x-5' : 'translate-x-0.5')} />
          </span>
        </button>
      </div>
      {blocked && <p className="text-sm text-gray-600 mt-3 mb-0">{BLOCKED}</p>}
      {failed && <p className="text-sm text-gray-500 mt-3 mb-0">No pudimos cargar tu preferencia. Recarga la página para intentarlo de nuevo.</p>}
      {error && <p role="alert" className="text-sm text-rose-700 mt-3 mb-0">{error}</p>}
    </Card>
  );
};
