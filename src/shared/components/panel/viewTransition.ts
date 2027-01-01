import { flushSync } from 'react-dom';

/**
 * Aplica un cambio de estado moviendo los elementos que tienen
 * view-transition-name (filas que se filtran, una foto que pasa al detalle).
 * Sin soporte, o con movimiento reducido, el cambio es inmediato.
 */
export function withPanelTransition(update: () => void) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || typeof document.startViewTransition !== 'function') {
    update();
    return;
  }
  const root = document.documentElement;
  root.dataset.panelTransition = '';
  const transition = document.startViewTransition(() => flushSync(update));
  // Otra transición puede interrumpir a esta: no es un error.
  transition.ready.catch(() => {});
  transition.finished.catch(() => {}).finally(() => {
    delete root.dataset.panelTransition;
  });
}
