// Convierte los clips de la ventanilla en cuadros WebP para el scroll.
// Uso: node tools/cuadros-ventanilla.mjs <carpeta con los .mp4> [LIM MAD ...]
// Sin códigos, procesa todos. Falla si un destino pasa el tope de peso.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const CLIPS = { PUQ: '02_punta_arenas.mp4', LIM: '03_lima.mp4', MIA: '04_miami.mp4', MAD: '05_madrid.mp4' };
const TAMANOS = {
  m: { cuadros: 48, ancho: 720, topeMB: 2.6 },
  d: { cuadros: 72, ancho: 950, topeMB: 6 },
};
const SEGUNDOS = 8;
// Deja fuera el marco de cabina que traen los clips: la ventanilla la dibuja la página.
const RECORTE = 'crop=iw*0.88:ih*0.80:iw*0.06:ih*0.09';
// Se prueban en orden hasta entrar en el tope: [calidad, fracción del ancho].
// Por debajo de 42 se notan los bloques, así que después se achica la imagen.
const INTENTOS = [[72, 1], [57, 1], [42, 1], [42, 0.88], [42, 0.76], [42, 0.62]];

const [origen, ...pedidos] = process.argv.slice(2);
if (!origen) throw new Error('Falta la carpeta de los clips.');
const codigos = pedidos.length ? pedidos : Object.keys(CLIPS);
let excedidos = 0;

for (const codigo of codigos) {
  if (!CLIPS[codigo]) throw new Error(`No hay clip para ${codigo}.`);
  for (const [nombre, t] of Object.entries(TAMANOS)) {
    const salida = resolve('public/ventanilla', codigo, nombre);
    let mb = Infinity;
    for (const [calidad, fraccion] of INTENTOS) {
      rmSync(salida, { recursive: true, force: true });
      mkdirSync(salida, { recursive: true });
      const r = spawnSync('ffmpeg', [
        '-v', 'error', '-y', '-i', join(origen, CLIPS[codigo]),
        // El grano del video pesa mucho y no aporta: hqdn3d lo suaviza.
        '-vf', `fps=${t.cuadros / SEGUNDOS},${RECORTE},hqdn3d=3:2:4:3,scale=${Math.round(t.ancho * fraccion)}:-2`,
        '-frames:v', String(t.cuadros), '-c:v', 'libwebp', '-quality', String(calidad),
        join(salida, '%03d.webp'),
      ], { stdio: 'inherit' });
      if (r.status !== 0) throw new Error(`ffmpeg falló con ${CLIPS[codigo]}`);
      const cuadros = readdirSync(salida);
      if (cuadros.length !== t.cuadros) throw new Error(`${codigo}/${nombre}: ${cuadros.length} cuadros`);
      mb = cuadros.reduce((suma, f) => suma + statSync(join(salida, f)).size, 0) / 1024 / 1024;
      console.log(`${codigo}/${nombre} calidad ${calidad}, ancho ${Math.round(t.ancho * fraccion)}: ${mb.toFixed(2)} MB`);
      if (mb <= t.topeMB) break;
    }
    if (mb > t.topeMB) excedidos++;
  }
}
if (excedidos) {
  console.error(`${excedidos} vistas pasan el tope de peso.`);
  process.exit(1);
}
