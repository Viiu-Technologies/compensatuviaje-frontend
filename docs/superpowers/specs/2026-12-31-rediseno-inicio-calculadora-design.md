# Rediseño de inicio y calculadora

Aprobado por Nilton el 2026-12-31 sobre la prueba `docs/superpowers/prototipos/ventanilla/viva.html`.

## Para qué

Que quien llega calcule la huella de su vuelo en la primera pantalla y entienda la cifra. Hoy la calculadora aparece después de unas tres pantallas de animación.

## Inicio

1. **Ventanilla.** Titular «¿Cuánto pesa tu próximo vuelo?», calculadora real y ventanilla con video del destino. El peso tipográfico de «pesa» sigue los kg. Al cambiar de destino baja y sube la persiana.
2. **Ciudad.** Con el scroll se atraviesa la ventanilla; las letras de la ciudad llegan de los bordes, pasan por varias fuentes y se detienen en la suya.
3. **Cifra.** Los kg suben mientras se dibuja la ruta.
4. **Boleto** (ancla `como-funciona`). Ruta, distancia, factor y total llegan de los cuatro lados. Termina con «Compensar huella».
5. **Árboles** (ancla `entorno-verde`). Crecen tantos como devuelve la calculadora.
6. Proyectos, verificar certificado, empresas, app, preguntas (cinco) y pie.

Salen del inicio: `HeroScroll`, `StandardsRibbon`, `Features` y el bosque 3D. Los estándares quedan en una línea bajo la calculadora.

## Calculadora

- Título de una línea y formulario desde arriba; en 390 × 844 el resultado se ve sin bajar.
- El resultado usa el boleto. Solo se animan la cifra y el cambio de ruta.
- «Cómo se calculó» queda plegado. El simulador de cabinas (`FactorRings`) pasa a `/metodologia`.
- Se corrige el control de pasajeros, que se sale de su tarjeta en celular.

## Reglas

- Toda cifra sale del backend o del ejemplo ya marcado como tal en `flight.ts`.
- Cualquier aeropuerto del buscador funciona. Sin clip propio se dibuja un cielo genérico: nunca se muestra la ciudad de otro destino.
- Lima, Miami, Madrid y Punta Arenas tienen fuente propia; las demás ciudades usan Outfit 800.
- Peso de cuadros por destino: hasta 1,5 MB en celular y 4 MB en escritorio. Solo se descarga el destino elegido, después de que la calculadora esté lista.
- Con `prefers-reduced-motion` no hay scroll fijado ni video: se muestran los estados finales.
- El movimiento automático se puede pausar.
- Las anclas actuales (`#calculadora`, `#proyectos`, `#verificar`, `#empresas`, `#faq`) siguen funcionando.
- Sin imágenes generadas con IA presentadas como proyectos reales.

## Fuera de alcance

Blog, login, paneles, backend, textos legales y clips nuevos. Los clips 16:9 reemplazan archivos sin tocar código.

## Enfoques

- **Canvas con secuencia de cuadros (elegido).** Responde bien al scroll en ambos sentidos y permite el recorte de ventanilla. Cuesta más peso y memoria, de ahí los topes.
- **`<video>` con `currentTime`.** Pesa menos, pero el avance a saltos depende del navegador, sobre todo en iOS.
- **Escena 3D.** Más libre, pero más pesada y se pierde el realismo de los clips.

## Queda a criterio de quien construye

Curvas y duraciones finas, partiendo de los valores de la prueba.
