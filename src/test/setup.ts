import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

// Sin globals de Vitest, Testing Library no limpia el DOM entre tests por sí sola.
afterEach(() => {
  cleanup()
})

// jsdom no trae matchMedia y GSAP lo consulta al cargarse.
window.matchMedia ??= ((media: string) => ({
  media,
  matches: false,
  addEventListener: () => {},
  removeEventListener: () => {},
  addListener: () => {},
  removeListener: () => {},
})) as unknown as typeof window.matchMedia
