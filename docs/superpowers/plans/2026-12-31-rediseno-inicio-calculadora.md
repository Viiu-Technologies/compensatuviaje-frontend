# Rediseño de inicio y calculadora: plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Inicio con la calculadora visible desde la primera pantalla y un viaje animado con el vuelo calculado; `/calculadora` más corta y con el mismo lenguaje.

**Architecture:** `flight.ts` sigue siendo la única fuente del vuelo. Las escenas nuevas viven en `components/viaje/`: funciones puras en `escenas.ts`, y un componente por escena que las lee en un solo `requestAnimationFrame`. La calculadora existente se reutiliza.

**Tech Stack:** React 19, TypeScript, canvas 2D, Lenis (ya presente), Vitest.

**Spec:** `docs/superpowers/specs/2026-12-31-rediseno-inicio-calculadora-design.md`. Referencia visual y valores: `docs/superpowers/prototipos/ventanilla/`.

## Global Constraints

- Sin dependencias nuevas.
- Cuadros por destino: ≤ 1,5 MB celular, ≤ 4 MB escritorio.
- Toda cifra sale de `useFlight()`.
- `prefers-reduced-motion`: estados finales, sin scroll fijado.
- Objetivos táctiles de 44 px o más; contraste AA.
- Rama `feat/rediseno-paginas`; commits sin línea de coautor de IA; PR a `develop`.

Rutas abreviadas: `C/` = `src/apps/public/components/`, `P/` = `src/apps/public/pages/`.

## Review Focus

1. Destino sin clip (Bogotá): cielo genérico, nunca otra ciudad (tarea 2).
2. Cambiar de destino varias veces seguidas: queda el último elegido (tarea 3).
3. La calculadora falla o no hay red: se ve el error y el boleto queda en «Ejemplo» (tarea 4).
4. Dos o más pasajeros, ida y vuelta: los factores del boleto multiplicados dan el total (tarea 4).
5. Ciudad larga («San Pedro de Atacama»): no se corta en 390 px (tarea 3).

---

### Task 1: Datos del vuelo

**Files:** Modify `C/howItWorks/flight.ts`, `C/QuickFlightCalculator.tsx`; Test `C/howItWorks/flight.viaje.test.ts`

**Produces:** `Flight` suma `cityFrom: string`, `cityTo: string`, `trees: number | null`; `compensationUrl(f: Flight): string`; `boletoDe(f: Flight): { ruta: string; km: string; factor: string; pasajeros: string | null; total: string }`

- [ ] Prueba: ejemplo → `cityTo === 'Lima'`, `trees === 5`; respuesta sin `equivalencies` → `trees === null`.
- [ ] Prueba: ida y vuelta SCL–MAD con 2 pasajeros → `ruta === 'SCL ⇄ MAD'`, `pasajeros === '× 2'`, y km total × factor × 2 difiere de `kg` en menos de 0,1 %.
- [ ] Prueba: `compensationUrl` conserva `origin, destination, cabin, passengers, roundTrip` con destino `/b2c/calculator`.
- [ ] `npx vitest run src/apps/public/components/howItWorks` → falla; implementar (la calculadora pasa a usar `compensationUrl`); repetir → pasa. Commit.

### Task 2: Escenas puras y cuadros

**Files:** Create `C/viaje/escenas.ts`, `C/viaje/clips.ts`, `tools/cuadros-ventanilla.mjs`, `public/ventanilla/{LIM,MIA,MAD,PUQ}/{m,d}/NNN.webp`; Test `C/viaje/escenas.test.ts`

**Produces:** `tramo(p, a, b): number`; `pesoDeKg(kg: number): number` (200–900, logarítmico entre 250 y 2600 kg); `cuadroEn(t: number, n: number): number` (vaivén); `clipDe(code: string): { base: string; n: number; foco: number } | null`; `cargarClip(code, 'm' | 'd', signal): Cuadros`, con `cuadro(i): HTMLImageElement | undefined` que devuelve el más cercano cargado

- [ ] Pruebas: `pesoDeKg(250) === 200`, `pesoDeKg(2600) === 900`, `pesoDeKg(9000) === 900`; `cuadroEn(n, n) === n - 1`; `clipDe('BOG') === null`.
- [ ] Fallan; implementar; pasan.
- [ ] Script con ffmpeg: `m` 48 cuadros a 540 px, `d` 72 a 950 px; recorte `iw*0.88:ih*0.80:iw*0.06:ih*0.09`. Termina con error si un destino supera el tope. Ejecutarlo con los clips de `compensa-linkedin/01-verano/clips`. Commit.

### Task 3: Ventanilla, ciudad y cifra

**Files:** Create `C/viaje/Ventanilla.tsx`, `C/viaje/Ventanilla.css`, `C/viaje/Ciudad.tsx`; Modify `C/QuickFlightCalculator.tsx`, `index.html` (tres fuentes más y Shrikhand, con `&text=` limitado a las letras de los cuatro nombres); Test `C/viaje/Ventanilla.test.tsx`

**Consumes:** tareas 1 y 2. **Produces:** `<Ventanilla />` con `id="inicio"` y `#calculadora`; prop `onFly?: () => void` en la calculadora compacta: botón principal «Volar esta ruta» y «Compensar huella» como enlace

- [ ] Pruebas: se muestra la calculadora en el primer render; «Pausar video» cambia a «Reproducir video»; con movimiento reducido no hay pausa y la cifra final está en el DOM; tres cambios seguidos LIM→MIA→MAD terminan en MAD; con BOG no se pide ningún archivo de `/ventanilla/`.
- [ ] Fallan; portar `index.html` y `viva.js` de la prueba; registrar `#calculadora` con el mecanismo de `getSectionScroller`; pasan.
- [ ] Revisar en 390 × 844 y 1440 × 900 con Lima, Punta Arenas y San Pedro de Atacama. Commit.

### Task 4: Boleto

**Files:** Create `C/viaje/Boleto.tsx`, `C/viaje/Boleto.css`; Test `C/viaje/Boleto.test.tsx`

**Produces:** `<Boleto animado?: 'scroll' | 'cifra' | false; id?: string />`

- [ ] Pruebas: muestra los cuatro datos de `boletoDe`; pieza de pasajeros solo si son más de uno; «Ejemplo» cuando `flight.example`; el enlace «Compensar huella» usa `compensationUrl`.
- [ ] Fallan; implementar; pasan. Commit.

### Task 5: Árboles

**Files:** Create `C/viaje/Arboleda.tsx`, `C/viaje/arbol.ts`; Test `C/viaje/Arboleda.test.tsx`

- [ ] Pruebas: texto «5 árboles urbanos» y «1 árbol urbano»; con `trees === null` no se renderiza la sección; se dibujan como máximo 30 árboles en pantallas menores de 800 px y el texto conserva la cifra real.
- [ ] Fallan; implementar con las ramas fijas en un canvas previo y solo el vaivén por cuadro; pasan.
- [ ] Medir con 42 árboles y CPU 4× más lenta: menos de 16 ms por cuadro. Commit.

### Task 6: Armar el inicio

**Files:** Modify `P/LandingPage.tsx`, `C/landing/SectionRail.tsx`, `C/FAQ.tsx`; Delete lo que quede sin uso de `C/heroScroll/`, `C/StandardsRibbon.*`; Test `P/LandingPage.test.tsx`

- [ ] Pruebas: orden de anclas `inicio, como-funciona, entorno-verde, proyectos, verificar, empresas, app, faq`; cinco preguntas: calcular, qué es compensar, cuánto cuesta, certificado y datos.
- [ ] Implementar; paradas del riel en el mismo orden; antes de borrar, confirmar con búsqueda que nada más lo importa.
- [ ] Probar cada ancla desde `/blog` y desde el inicio. Commit.

### Task 7: Calculadora

**Files:** Modify `P/CalculatorPage.tsx`, `P/CalculatorPage.css`, `C/QuickFlightCalculator.css`, `P/MethodologyPage.tsx`; Test `P/CalculatorPage.test.tsx`

- [ ] Pruebas: el resultado usa `Boleto`; «Cómo se calculó» es un `<details>` cerrado; `FactorRings` no está en esta página y sí en metodología.
- [ ] Implementar. En 390 × 844: total visible sin bajar y `scrollWidth === innerWidth`; el control de pasajeros cabe en su tarjeta. Commit.

### Task 8: Verificación

- [ ] `npm test`, `npm run typecheck`, `npm run build`: sin errores nuevos respecto de `main`.
- [ ] Lighthouse móvil de `/` y `/calculadora` en `npm run preview`, contra `main`: LCP y CLS iguales o mejores.
- [ ] Teclado, movimiento reducido, sin red y un teléfono real (lo prueba Nilton).
