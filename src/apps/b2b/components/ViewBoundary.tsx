import React from 'react';
import { btn } from '../ui';

/**
 * Aísla cada sección del panel: si una vista falla al renderizar (por ejemplo,
 * un dato que llega con otra forma), muestra un aviso en esa sección y el
 * resto del panel, con el menú, sigue funcionando.
 */
interface Props {
  /** Cambia al navegar: reinicia el estado de error. */
  resetKey: string;
  children: React.ReactNode;
}

interface State {
  failed: boolean;
}

export default class ViewBoundary extends React.Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidUpdate(prev: Props) {
    if (prev.resetKey !== this.props.resetKey && this.state.failed) this.setState({ failed: false });
  }

  componentDidCatch(error: unknown) {
    console.error('[B2B] Error en la sección', this.props.resetKey, error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="rounded-xl border border-gray-200 bg-white p-6 sm:p-8">
        <h2 className="m-0 text-xl font-semibold text-gray-900">No pudimos mostrar esta sección</h2>
        <p className="m-0 mt-2 text-base text-gray-600">Recarga la página. Si el problema sigue, escríbenos.</p>
        <button type="button" onClick={() => window.location.reload()} className={`${btn.primary} mt-5`}>Recargar</button>
      </div>
    );
  }
}
