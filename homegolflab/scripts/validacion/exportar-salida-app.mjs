// Exporta `salida-app.json` (formato de scripts/validacion/README.md) corriendo el MISMO análisis de la app sobre una carpeta de clips.
// Bloque 7, paso 1 del plan v2 (24 nov 2026). No cambia ningún umbral ni ninguna regla de la app: solo la maneja como lo haría una persona.
//
// Requisitos:
//   - La app en desarrollo en otra terminal:  npm run dev -- --port 5199 --strictPort   (los ganchos __hglDebug / __hglBall solo existen en desarrollo)
//   - puppeteer-core y ffmpeg-static en una carpeta de herramientas (HGL_TOOLS; por defecto C:/Users/Ryan/dev/hgl-video-tools) y Chrome (HGL_CHROME).
// Uso (desde homegolflab/):
//   node scripts/validacion/exportar-salida-app.mjs --clips <carpeta> --marcas marcas.csv --out salida-app.json [--url http://127.0.0.1:5199] [--solo a.mp4,b.mp4]
//
// Qué hace por clip (el tipo sale del nombre, igual que en medir.mjs):
//   swing-*      pestaña Swing, un navegador limpio por clip, «Analizar swing». Lee vista y los instantes inicio/tope/impacto del resultado.
//   driver-/hierro7-/wedge-/dificil-*   Ball tracking, pestaña Video. Necesita la fila del clip en marcas.csv: toca la bola donde la marcaste
//                (cuadro1, x1, y1) y arranca un poco antes. Sin marca (o sin_marca = 1) el clip se omite y se dice en `omitido`.
// El número de cuadro es round(milisegundos del video × fps ÷ 1000), con los fps leídos del propio archivo (ffmpeg). Es la misma convención
// de las marcas a mano (cuadro = instante × fps).
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseCsv, tipoDeClip } from './medir.mjs';

/* ───────────── Funciones puras (con pruebas en exportar-salida-app.test.mjs) ───────────── */

/** Cuadro de video para un instante en milisegundos. */
export const cuadroDe = (tMs, fps) => Math.round((tMs / 1000) * fps);

/** Opción de fps que ofrece la pantalla de Ball tracking (30 o 60) para los fps reales del archivo. */
export const elegirFps = (fps) => (fps >= 45 ? '60' : '30');

/** Instante de arranque del deslizador (pasos de 0,1 s): 0,3 s antes de la bola quieta, sin pasar de 0. */
export const inicioDeslizador = (cuadro1, fps) => Math.max(0, Math.floor((cuadro1 / fps - 0.3) * 10) / 10);

const decimal = (v, coma) => {
  if (v === undefined || v === null || String(v).trim() === '') return null;
  const n = Number(coma ? String(v).replace(',', '.') : v);
  return Number.isFinite(n) ? n : null;
};
const verdadero = (v) => ['1', 'true', 'si', 'sí', 'x'].includes(String(v ?? '').trim().toLowerCase());

/** Marca de un tiro: dónde tocar la bola. null si no hay fila o no sirve. */
export function marcaDeTiro(filas, archivo) {
  const f = filas.find((r) => (r.archivo ?? '').trim().toLowerCase() === archivo.toLowerCase());
  if (!f) return null;
  const c = !!f.__decimalComa;
  const m = { cuadro1: decimal(f.cuadro1, c), x1: decimal(f.x1, c), y1: decimal(f.y1, c), sinMarca: verdadero(f.sin_marca) };
  return m.sinMarca || [m.cuadro1, m.x1, m.y1].some((v) => v === null) ? null : m;
}

/** Elemento de `salida-app.json` para un swing. `result` es `__hglDebug.result`: un texto de error o el resultado del análisis. */
export function armarSwing(archivo, result, fps) {
  if (!result || typeof result === 'string') return { archivo, swing: null, error: typeof result === 'string' ? result : 'sin resultado' };
  const t = result.times;
  if (!t) return { archivo, swing: null, error: 'el resultado no trae tiempos' };
  return {
    archivo,
    swing: { vista: result.view ?? null, inicio: cuadroDe(t.address, fps), tope: cuadroDe(t.top, fps), impacto: cuadroDe(t.impact, fps) },
    // Para la calibración (bloque 11): el valor de cada medida, lo que dijo la app de cada una (clave y gravedad) y la nota. medir.mjs los ignora.
    medidas: result.metrics ?? null,
    observaciones: (result.feedback ?? []).map((f) => ({ clave: f.key, gravedad: f.severity })),
    puntuacion: typeof result.score === 'number' ? result.score : null,
    zurdo: typeof result.lefty === 'boolean' ? result.lefty : null,
  };
}

/** Elemento de `salida-app.json` para un tiro. `res` es `TrackResult` (`__hglBall.res`) y `summary` es `summarizeFlight(res)`. */
export function armarTiro(archivo, res, summary, fps) {
  if (!res || !summary) return { archivo, ballTracking: { detectado: false, released: false, launchAngleDeg: null, puntos: [] } };
  return {
    archivo,
    ballTracking: {
      detectado: summary.detected > 0,
      released: res.released ?? true,
      launchAngleDeg: typeof summary.launchAngleDeg === 'number' ? summary.launchAngleDeg : null,
      puntos: res.points.map((p) => ({ cuadro: cuadroDe(p.t, fps), x: p.x, y: p.y, source: p.source })),
    },
  };
}

/* ───────────── Navegador ───────────── */

const clean = (v) => (v ? v.replace(/\\/g, '/').replace(/\/$/, '') : v);

function fpsDelArchivo(ffmpeg, archivo) {
  const r = spawnSync(ffmpeg, ['-hide_banner', '-i', archivo], { encoding: 'utf8' });
  const m = /(\d+(?:\.\d+)?)\s*fps/.exec(r.stderr ?? '');
  return m ? Number(m[1]) : null;
}

const botonConTexto = (page, re) => page.evaluate((src) => {
  const b = [...document.querySelectorAll('button')].find((x) => new RegExp(src).test(x.textContent || '') && !x.disabled);
  if (b) { b.click(); return true; }
  return false;
}, re.source);

async function nuevaPagina(browser, url) {
  const ctx = await browser.createBrowserContext(); // contexto limpio: sin cuota ni candado de Ball tracking usados
  const page = await ctx.newPage();
  await page.setViewport({ width: 430, height: 932, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('homegolflab-lang', 'es'); } catch { /* sin almacenamiento */ } });
  return { ctx, page };
}

async function exportarSwing(browser, url, archivo, ruta, fps) {
  const { ctx, page } = await nuevaPagina(browser, url);
  try {
    await page.goto(`${url}/swing`, { waitUntil: 'networkidle0', timeout: 120000 });
    await botonConTexto(page, /^ *Entendido *$/); // aviso «Antes de grabar tu swing»
    await page.waitForSelector('input[type=file]', { timeout: 30000 });
    await (await page.$('input[type=file]')).uploadFile(resolve(ruta));
    await page.waitForSelector('video', { timeout: 30000 });
    await new Promise((r) => setTimeout(r, 500));
    if (!(await botonConTexto(page, /Analizar swing/))) return { archivo, swing: null, error: 'no se encontró el botón Analizar swing' };
    await page.waitForFunction(() => window.__hglDebug && window.__hglDebug.done === true, { timeout: 300000, polling: 500 });
    const result = await page.evaluate(() => JSON.parse(JSON.stringify(window.__hglDebug.result ?? null)));
    return armarSwing(archivo, result, fps);
  } catch (e) {
    return { archivo, swing: null, error: String(e).slice(0, 200) };
  } finally { await ctx.close(); }
}

async function exportarTiro(browser, url, archivo, ruta, fps, marca) {
  const { ctx, page } = await nuevaPagina(browser, url);
  try {
    await page.goto(`${url}/tracking`, { waitUntil: 'networkidle0', timeout: 120000 });
    await botonConTexto(page, /^ *Entendido *$/); // aviso «Antes de grabar tu tiro»
    if (!(await botonConTexto(page, /^\s*Video\s*$/))) return { archivo, ballTracking: null, error: 'no se encontró la pestaña Video' };
    await page.waitForSelector('input[type=file]', { timeout: 30000 });
    await (await page.$('input[type=file]')).uploadFile(resolve(ruta));
    await page.waitForSelector('canvas', { timeout: 60000 });
    // La pantalla ya leyó el video cuando el lienzo tiene tamaño (y, si dura más de 1,5 s, aparece el deslizador de arranque).
    await page.waitForFunction(() => { const c = document.querySelector('canvas'); return !!c && c.getBoundingClientRect().height > 50; }, { timeout: 90000 });
    await page.waitForSelector('input[type=range]', { timeout: 15000 }).catch(() => {});
    // Fps de la pantalla y arranque del deslizador (si el video dura más de 1,5 s aparece).
    await botonConTexto(page, new RegExp(`^\\s*${elegirFps(fps)} fps\\s*$`));
    const start = inicioDeslizador(marca.cuadro1, fps);
    await page.evaluate((s) => {
      const r = document.querySelector('input[type=range]');
      if (!r) return;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(r, String(s));
      r.dispatchEvent(new Event('input', { bubbles: true }));
    }, start);
    await new Promise((r) => setTimeout(r, 1500)); // el cuadro del nuevo arranque se dibuja
    const caja = await page.evaluate(() => { const c = document.querySelector('canvas'); const b = c.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; });
    await page.mouse.click(caja.x + marca.x1 * caja.w, caja.y + marca.y1 * caja.h);
    await new Promise((r) => setTimeout(r, 300));
    await page.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => /Seguir la bola/.test(b.textContent || '') && !b.disabled), { timeout: 30000 }).catch(() => {});
    if (!(await botonConTexto(page, /Seguir la bola/))) {
      if (process.env.HGL_DEBUG_DIR) await page.screenshot({ path: `${process.env.HGL_DEBUG_DIR}/${archivo}.fallo.png` }).catch(() => {});
      return { archivo, ballTracking: null, error: 'no se pudo pulsar Seguir la bola (¿el toque no cayó en el cuadro?)' };
    }
    await page.waitForFunction(() => window.__hglBall && window.__hglBall.done === true, { timeout: 300000, polling: 500 });
    const out = await page.evaluate(() => JSON.parse(JSON.stringify({ res: window.__hglBall.res ?? null, summary: window.__hglBall.summary ?? null, error: !!window.__hglBall.error })));
    if (out.error) return { archivo, ballTracking: null, error: 'el seguimiento terminó con error' };
    return armarTiro(archivo, out.res, out.summary, fps);
  } catch (e) {
    return { archivo, ballTracking: null, error: String(e).slice(0, 200) };
  } finally { await ctx.close(); }
}

/* ───────────── Programa principal ───────────── */

async function main() {
  const args = Object.fromEntries(process.argv.slice(2).reduce((acc, v, i, a) => (v.startsWith('--') ? [...acc, [v.slice(2), a[i + 1] && !a[i + 1].startsWith('--') ? a[i + 1] : '1']] : acc), []));
  if (!args.clips || !args.out) { console.error('Uso: node scripts/validacion/exportar-salida-app.mjs --clips <carpeta> --marcas marcas.csv --out salida-app.json [--url ...] [--solo a.mp4,b.mp4]'); process.exit(2); }
  const url = (args.url ?? 'http://127.0.0.1:5199').replace(/\/$/, '');
  const tools = clean(process.env.HGL_TOOLS ?? 'C:/Users/Ryan/dev/hgl-video-tools');
  const chrome = clean(process.env.HGL_CHROME) ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const require = createRequire(`${tools}/package.json`);
  const puppeteer = require('puppeteer-core');
  const ffmpeg = require('ffmpeg-static');
  const marcas = args.marcas && existsSync(args.marcas) ? parseCsv(readFileSync(args.marcas, 'utf8')) : [];
  const solo = args.solo ? new Set(args.solo.split(',').map((s) => s.toLowerCase())) : null;
  const archivos = readdirSync(args.clips).filter((f) => /\.(mp4|mov|m4v)$/i.test(f)).filter((f) => !solo || solo.has(f.toLowerCase())).sort();

  const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
  const clips = [];
  try {
    for (const archivo of archivos) {
      const ruta = join(args.clips, archivo);
      const tipo = tipoDeClip(archivo);
      const fps = fpsDelArchivo(ffmpeg, ruta);
      const t0 = Date.now();
      let el;
      if (tipo === 'desconocido') el = { archivo, omitido: 'el nombre no empieza con swing-, driver-, hierro7-, wedge- ni dificil-' };
      else if (!fps) el = { archivo, omitido: 'no se pudieron leer los fps del archivo' };
      else if (tipo === 'swing') el = await exportarSwing(browser, url, archivo, ruta, fps);
      else {
        const marca = marcaDeTiro(marcas, archivo);
        el = marca ? await exportarTiro(browser, url, archivo, ruta, fps, marca) : { archivo, omitido: 'sin marca para tocar la bola (falta la fila o sin_marca = 1)' };
      }
      clips.push({ ...el, fps });
      console.log(`${basename(archivo)} (${tipo}, ${fps ?? '?'} fps): ${el.omitido ? 'OMITIDO: ' + el.omitido : el.error ? 'ERROR: ' + el.error : 'ok'} · ${Math.round((Date.now() - t0) / 1000)} s`);
    }
  } finally { await browser.close(); }
  writeFileSync(args.out, JSON.stringify({ generado: new Date().toISOString(), url, clips }, null, 2));
  console.log(`Listo: ${clips.length} clips en ${args.out}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
