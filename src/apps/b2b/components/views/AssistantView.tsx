import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../../auth/context/AuthContext';
import { assistantHistoryKey, loadAssistantHistory, saveAssistantHistory } from '../../../../shared/utils/assistantHistory';
import { FaPaperPlane } from 'react-icons/fa';
import { LEGAL } from '../../../../shared/config/legal';
import { McpConnectTrigger } from '../../../../shared/components/McpConnectTrigger';
import { askAssistant, assistantErrorMessage, type ChatTurn } from '../../services/assistantService';
import { btn, Card, cx, inputCls } from '../../ui';
import { ErrorNote } from '../viewKit';

/**
 * Asistente IA con los datos reales de la empresa (CTV-12).
 *
 * Usa Doctor IA del backend (Gemini), que consulta la huella pendiente, las
 * órdenes y los proyectos disponibles de la empresa del usuario autenticado.
 * La versión anterior a la de mantenimiento respondía textos fijos y mostraba
 * cifras inventadas; esta nunca muestra datos que no vengan del backend.
 *
 * La conversación se guarda en sessionStorage, por usuario (dura mientras la
 * pestaña esté abierta y se borra al cerrar sesión), y se envía como historial
 * en cada pregunta.
 */

const MAX_LENGTH = 2000;

const SUGGESTIONS = [
  '¿Cuánto CO₂ nos falta compensar?',
  '¿Qué proyectos hay disponibles y a qué precio?',
  '¿Cómo van nuestras órdenes?',
  '¿Cuánto emite un vuelo de Santiago a Madrid en ejecutiva?',
];

/** **negrita** dentro de una línea, sin insertar HTML. */
const inline = (text: string) =>
  text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : <React.Fragment key={i}>{part}</React.Fragment>
  );

/** Texto del asistente: párrafos y listas simples ("- " o "1. "). */
const Formatted: React.FC<{ text: string }> = ({ text }) => {
  const blocks: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) {
      blocks.push(
        <ul key={blocks.length} className="m-0 my-1 pl-5 list-disc [&>li+li]:mt-0.5">
          {list.map((item, i) => <li key={i}>{inline(item)}</li>)}
        </ul>
      );
      list = [];
    }
  };
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    const item = line.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/);
    if (item) {
      list.push(item[1]);
      continue;
    }
    flush();
    if (line) blocks.push(<p key={blocks.length} className="m-0 my-1">{inline(line)}</p>);
  }
  flush();
  return <>{blocks}</>;
};

const AssistantView: React.FC<{ onNavigate?: (tab: string) => void }> = () => {
  // El historial es de cada usuario: sin esto, quien entraba después en la misma
  // pestaña veía (y reenviaba a la IA) la conversación de la cuenta anterior.
  const { user } = useAuth();
  const storageKey = assistantHistoryKey('b2b', user?.id);
  const [conversation, setConversation] = useState<ChatTurn[]>(() => loadAssistantHistory<ChatTurn>(storageKey));
  const [loadedKey, setLoadedKey] = useState(storageKey);
  if (loadedKey !== storageKey) {
    // Cambió el usuario (o terminó de cargar): se muestra su propio historial.
    setLoadedKey(storageKey);
    setConversation(loadAssistantHistory<ChatTurn>(storageKey));
  }
  const [draft, setDraft] = useState('');
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    saveAssistantHistory(storageKey, conversation);
    // Solo se desplaza el recuadro de la conversación, no la página.
    const box = logRef.current;
    if (!box || conversation.length === 0) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    box.scrollTo({ top: box.scrollHeight, behavior: reduced ? 'auto' : 'smooth' });
  }, [conversation, waiting, storageKey]);

  const ask = async (text: string) => {
    const message = text.trim();
    if (!message || waiting) return;
    const history = conversation;
    setConversation([...history, { role: 'user', content: message }]);
    setDraft('');
    setError(null);
    setWaiting(true);
    try {
      const reply = await askAssistant(message, history);
      setConversation((current) => [...current, { role: 'model', content: reply.message }]);
    } catch (err) {
      setError(assistantErrorMessage(err));
      // La pregunta vuelve al cuadro para reintentar sin escribirla de nuevo.
      setConversation(history);
      setDraft(message);
    } finally {
      setWaiting(false);
      inputRef.current?.focus();
    }
  };

  const reset = () => {
    setConversation([]);
    setError(null);
    setDraft('');
  };

  const empty = conversation.length === 0;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      {empty ? (
        <div>
          <h2 className="m-0 text-2xl font-semibold leading-tight text-gray-900 sm:text-3xl">¿Qué quieres saber de tu empresa?</h2>
          <p className="m-0 mt-2 max-w-[60ch] text-base text-gray-600">Responde con tus emisiones registradas, tus órdenes y los proyectos disponibles.</p>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="m-0 text-xl font-semibold text-gray-900">Conversación</h2>
          <button type="button" className={btn.secondary} onClick={reset} disabled={waiting}>Nueva conversación</button>
        </div>
      )}

      {!empty && (
        <Card className="overflow-hidden" as="div">
          <div ref={logRef} className="flex max-h-[55vh] flex-col gap-4 overflow-y-auto overscroll-contain p-5" aria-live="polite" tabIndex={0} role="log" aria-label="Conversación con el asistente">
            {conversation.map((turn, i) => (
              <div key={i} className={cx('ctv-pop flex', turn.role === 'user' ? 'justify-end' : 'justify-start')}>
                <div className={cx('max-w-[85%] rounded-xl px-4 py-2.5 text-base leading-relaxed [overflow-wrap:anywhere]', turn.role === 'user' ? 'whitespace-pre-wrap bg-brand-900 text-white' : 'bg-gray-100 text-gray-900')}>
                  <span className="sr-only">{turn.role === 'user' ? 'Tú: ' : 'Asistente: '}</span>
                  {turn.role === 'user' ? turn.content : <Formatted text={turn.content} />}
                </div>
              </div>
            ))}
            {waiting && <p className="m-0 text-sm text-gray-600">Consultando los datos de tu empresa</p>}
          </div>
        </Card>
      )}

      <div>
        <form
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            ask(draft);
          }}
        >
          <div className="min-w-0 flex-1">
            <label htmlFor="assistant-input" className="mb-1.5 block text-sm font-medium text-gray-700">Tu pregunta</label>
            <textarea
              id="assistant-input"
              ref={inputRef}
              rows={2}
              maxLength={MAX_LENGTH}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  // El Enter que confirma una composición (IME) no debe enviar; Safari reporta keyCode 229.
                  if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                  ask(draft);
                }
              }}
              className={cx(inputCls, 'block max-h-40 resize-none')}
              disabled={waiting}
            />
          </div>
          <button type="submit" className={btn.primary} disabled={waiting || !draft.trim()}>
            <FaPaperPlane className="h-3.5 w-3.5" aria-hidden="true" />
            {waiting ? 'Consultando' : 'Preguntar'}
          </button>
        </form>
        {error && <ErrorNote className="mt-3">{error}</ErrorNote>}
      </div>

      {empty && (
        <ul className="m-0 list-none divide-y divide-gray-200 border-y border-gray-200 p-0" aria-label="Preguntas de ejemplo">
          {SUGGESTIONS.map((s) => (
            <li key={s}>
              <button
                type="button"
                onClick={() => ask(s)}
                disabled={waiting}
                className="min-h-12 w-full cursor-pointer border-0 bg-transparent px-1 py-3 text-left text-base text-brand-900 transition-colors hover:bg-gray-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-700"
              >
                {s}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="m-0 max-w-[52ch] text-sm text-gray-600">
          Las respuestas las escribe una IA: revisa en el panel las cifras importantes. Si prefieres hablar con una persona,{' '}
          <a href={`mailto:${LEGAL.emails.support}`} className="font-semibold text-brand-700 underline underline-offset-4">escríbenos</a>.
        </p>
        <McpConnectTrigger role="b2b" />
      </div>
    </div>
  );
};

export default AssistantView;
