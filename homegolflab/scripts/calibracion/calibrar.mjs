// Calibración de los rangos del swing (bloque 11, paso 6 del plan v2, 24 nov 2026).
// Lee la salida del exportador (`scripts/validacion/exportar-salida-app.mjs`), `clips.csv` y `etiquetas.csv` y da, por medida:
//   - el ruido (cuánto varía la medida sin que cambie el swing, con las series de repetibilidad y de cámara),
//   - la coincidencia de la app con las etiquetas humanas (k/n, Wilson 95 %, matriz bien/mejorar/corregir),
//   - una propuesta de límites (solo con el grupo `calibracion`),
//   - la dirección contra el nivel del golfista y la comparación diestros/zurdos.
// Con `--evaluar limites.json --una-sola-vez` mide el grupo `evaluacion` UNA vez con los límites ya fijados.
// No toca `swing.ts` ni ningún umbral: solo propone. Los límites los aprueba una persona y los escribe en el código con sus pruebas.
// Uso: node scripts/calibracion/calibrar.mjs --salida salida-app.json --clips clips.csv --etiquetas etiquetas.csv [--grupo calibracion] [--out informe.md] [--json informe.json]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parseCsv, wilsonLower } from '../validacion/medir.mjs';

/* ───────────── Criterios (se fijan por escrito antes de evaluar; ver docs/calibracion/protocolo-calibracion.md) ───────────── */
export const CRITERIO = Object.freeze({
  coincidenciaMin: 0.75,   // «calibrada» si coincide con la etiqueta humana en el 75 % o más de los swings del grupo evaluacion
  ruidoMaxFraccion: 0.5,   // y su ruido (2 × desviación estándar) es menor que la mitad de la franja de «mejorar»
  minPropuesta: 12,        // menos swings etiquetados que esto: no se propone ningún límite
  grupoCalibracion: 'calibracion',
  grupoEvaluacion: 'evaluacion',
});

const SEV = { bien: 0, mejorar: 1, corregir: 2 };
const SEV_DE_APP = { good: 0, improve: 1, fix: 2 };
const NOMBRE = ['bien', 'mejorar', 'corregir'];

/**
 * Las medidas de `docs/calibracion/inventario-rangos.md`. Cada medida tiene «lados»: `alto` = es malo cuando el valor sube de `bien`;
 * `bajo` = es malo cuando baja de `bien`. `corregir` = límite de «corregir» (null = ese lado no tiene «corregir»). `abs` = se juzga el valor absoluto.
 * `claves` = claves de las observaciones de la app (`observaciones[].clave`) que juzgan esa medida; si la app no emite ninguna, cuenta como «bien».
 */
export const MEDIDAS = [
  { vista: 'frente', id: 'tempoRatio', lados: [{ dir: 'bajo', bien: 2.3, corregir: 1.3 }, { dir: 'alto', bien: 3.7, corregir: 5.0 }], claves: ['tempo'] },
  { vista: 'frente', id: 'shoulderTurnDeg', lados: [{ dir: 'bajo', bien: 75, corregir: 55 }], claves: ['shoulders'] },
  { vista: 'frente', id: 'hipTurnDeg', lados: [{ dir: 'alto', bien: 60, corregir: null }], claves: ['hips'] },
  { vista: 'frente', id: 'spineChangeDeg', abs: true, lados: [{ dir: 'alto', bien: 15, corregir: 22 }], claves: ['spine'] },
  { vista: 'frente', id: 'headSwayPct', lados: [{ dir: 'alto', bien: 25, corregir: 45 }], claves: ['head'] },
  { vista: 'frente', id: 'hipSwayPct', lados: [{ dir: 'alto', bien: 15, corregir: 30 }], claves: ['sway'] },
  { vista: 'frente', id: 'hipShiftPct', lados: [{ dir: 'bajo', bien: 8, corregir: -5 }, { dir: 'alto', bien: 55, corregir: null }], claves: ['shift', 'slide'] },
  { vista: 'frente', id: 'leadArmDeg', lados: [{ dir: 'bajo', bien: 140, corregir: null }], claves: ['arm'] },
  { vista: 'frente', id: 'handsAddressPct', lados: [{ dir: 'bajo', bien: -20, corregir: null }, { dir: 'alto', bien: 85, corregir: null }], claves: ['hands'] },
  { vista: 'frente', id: 'handsTopPct', lados: [{ dir: 'bajo', bien: 0, corregir: null }], claves: ['height'] },
  { vista: 'atras', id: 'spineAddressDeg', lados: [{ dir: 'bajo', bien: 25, corregir: 15 }, { dir: 'alto', bien: 45, corregir: 55 }], claves: ['setup'] },
  { vista: 'atras', id: 'kneeFlexDeg', lados: [{ dir: 'bajo', bien: 10, corregir: null }, { dir: 'alto', bien: 38, corregir: null }], claves: ['knees'] },
  { vista: 'atras', id: 'spineTopChangeDeg', abs: true, lados: [{ dir: 'alto', bien: 8, corregir: 14 }], claves: ['top'] },
  { vista: 'atras', id: 'spineImpactChangeDeg', abs: true, lados: [{ dir: 'alto', bien: 7, corregir: 14 }], claves: ['spine'] },
  { vista: 'atras', id: 'hipTopPct', lados: [{ dir: 'alto', bien: 8, corregir: 16 }], claves: ['hipsTop'] },
  { vista: 'atras', id: 'hipAdvancePct', lados: [{ dir: 'alto', bien: 6, corregir: 14 }], claves: ['extension'] },
  { vista: 'atras', id: 'headVerticalPct', abs: true, lados: [{ dir: 'alto', bien: 18, corregir: 30 }], claves: ['head'] },
  { vista: 'atras', id: 'headForwardPct', abs: true, lados: [{ dir: 'alto', bien: 22, corregir: 35 }], claves: ['head'] },
  { vista: 'atras', id: 'handsAddressPct', lados: [{ dir: 'alto', bien: 30, corregir: 45 }, { dir: 'bajo', bien: -5, corregir: null }], claves: ['hands'] },
  { vista: 'atras', id: 'handsDepthTopPct', lados: [{ dir: 'alto', bien: 65, corregir: null }, { dir: 'bajo', bien: -20, corregir: null }], claves: ['depth'] },
  { vista: 'atras', id: 'handsTopPct', lados: [{ dir: 'bajo', bien: 0, corregir: null }], claves: ['height'] },
];

/** Única dirección con respaldo verificado en las fichas (Yamamoto 2023): la inclinación frontal es más estable en quien tiene más pericia. */
export const DIRECCION_ESPERADA = { 'frente:spineChangeDeg': 'sube con peor nivel' };
const NIVEL = { pro: 0, bajo: 1, medio: 2, alto: 3 };

/* ───────────── Matemática pura ───────────── */

export const clave = (m) => `${m.vista}:${m.id}`;
export const valorDe = (m, v) => (m.abs ? Math.abs(v) : v);

/** Gravedad (0 bien, 1 mejorar, 2 corregir) de un valor con unos lados dados. */
export function clasificar(v, lados, abs = false) {
  const x = abs ? Math.abs(v) : v;
  let sev = 0;
  for (const l of lados) {
    if (l.dir === 'alto' && x > l.bien) sev = Math.max(sev, l.corregir !== null && x > l.corregir ? 2 : 1);
    if (l.dir === 'bajo' && x < l.bien) sev = Math.max(sev, l.corregir !== null && x < l.corregir ? 2 : 1);
  }
  return sev;
}

export const media = (a) => a.reduce((s, x) => s + x, 0) / a.length;
export const desviacion = (a) => (a.length < 2 ? null : Math.sqrt(a.reduce((s, x) => s + (x - media(a)) ** 2, 0) / (a.length - 1)));

/** Ancho de la franja de «mejorar» (la más angosta de las cerradas por los dos lados). null si ningún lado tiene «corregir». */
export function franjaMejorar(lados) {
  const w = lados.filter((l) => l.corregir !== null).map((l) => Math.abs(l.bien - l.corregir));
  return w.length ? Math.min(...w) : null;
}

/** Desviación estándar combinada de varias series (cada serie = lista de valores del mismo swing). */
export function ruidoDeSeries(series) {
  const vars = series.map((s) => desviacion(s)).filter((d) => d !== null).map((d) => d * d);
  return vars.length ? Math.sqrt(media(vars)) : null;
}

/** Rho de Spearman (con rangos medios en los empates). null si hay menos de 3 pares o no varía. */
export function spearman(xs, ys) {
  if (xs.length < 3) return null;
  const rangos = (a) => {
    const idx = a.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]);
    const r = new Array(a.length);
    for (let i = 0; i < idx.length;) {
      let j = i;
      while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++;
      for (let k = i; k <= j; k++) r[idx[k][1]] = (i + j) / 2 + 1;
      i = j + 1;
    }
    return r;
  };
  const rx = rangos(xs), ry = rangos(ys);
  const mx = media(rx), my = media(ry);
  const num = rx.reduce((s, v, i) => s + (v - mx) * (ry[i] - my), 0);
  const den = Math.sqrt(rx.reduce((s, v) => s + (v - mx) ** 2, 0) * ry.reduce((s, v) => s + (v - my) ** 2, 0));
  return den === 0 ? null : num / den;
}

const exactitud = (pares, lados, abs) => (pares.length ? pares.filter((p) => clasificar(p.v, lados, abs) === p.sev).length / pares.length : null);

/**
 * Propone límites buscando, lado por lado y con los demás lados fijos, los cortes que más coinciden con las etiquetas.
 * `pares` = [{ v, sev }]. Los candidatos son los puntos medios entre valores observados. Los lados sin «corregir» siguen sin él.
 */
export function proponerLados(pares, lados, abs = false) {
  const vals = [...new Set(pares.map((p) => valorDe({ abs }, p.v)))].sort((a, b) => a - b);
  const medios = vals.slice(1).map((v, i) => (v + vals[i]) / 2);
  const nuevos = lados.map((l) => ({ ...l }));
  nuevos.forEach((l, i) => {
    let mejor = { acc: exactitud(pares, nuevos, abs), bien: l.bien, corregir: l.corregir };
    for (const b of medios) {
      const cortes = l.corregir === null ? [null] : medios.filter((c) => (l.dir === 'alto' ? c > b : c < b));
      for (const c of cortes) {
        const prueba = nuevos.map((x, k) => (k === i ? { ...x, bien: b, corregir: c } : x));
        const acc = exactitud(pares, prueba, abs);
        if (acc > mejor.acc + 1e-9) mejor = { acc, bien: b, corregir: c };
      }
    }
    l.bien = redondear(mejor.bien);
    l.corregir = mejor.corregir === null ? null : redondear(mejor.corregir);
  });
  return nuevos;
}
const redondear = (x) => Math.round(x * 100) / 100;

/* ───────────── Armado de los datos ───────────── */


/** Une salida de la app, clips y etiquetas en una lista de swings con sus medidas. */
export function unir({ salida, clips, etiquetas }) {
  const porArchivo = new Map((salida?.clips ?? []).map((c) => [c.archivo, c]));
  const info = new Map(clips.map((c) => [c.archivo, c]));
  const swings = [];
  for (const [archivo, c] of info) {
    const app = porArchivo.get(archivo);
    const sw = app?.swing ? app : null;
    swings.push({
      archivo, golfista: c.golfista, mano: c.mano || null, nivel: c.nivel || null, vista: c.vista || sw?.swing?.vista || null,
      serie: c.serie || 'normal', grupo: c.grupo || null,
      medidas: sw?.medidas ?? null, observaciones: sw?.observaciones ?? [], error: app?.error ?? (app ? null : 'el clip no está en la salida de la app'),
    });
  }
  const etiq = [];
  for (const f of etiquetas) {
    const etiqueta = (f.etiqueta ?? '').trim().toLowerCase();
    if (!(etiqueta in SEV)) continue; // en blanco o con otro texto: no cuenta
    etiq.push({ archivo: (f.archivo ?? '').trim(), medida: (f.medida ?? '').trim(), etiqueta, etiquetador: (f.etiquetador ?? '').trim() || '?' });
  }
  return { swings, etiquetas: etiq };
}

const gravedadDeLaApp = (sw, m) => {
  const hallada = sw.observaciones.filter((o) => m.claves.includes(o.clave)).map((o) => SEV_DE_APP[o.gravedad]).filter((x) => x !== undefined);
  return hallada.length ? Math.max(...hallada) : 0; // «no hay mensaje» = bien
};

/** Pares valor/etiqueta por medida, solo del grupo pedido y con etiqueta de una sola persona (la primera) por swing y medida. */
export function paresPorMedida(datos, grupo) {
  const out = new Map();
  const visto = new Set();
  const swing = new Map(datos.swings.map((s) => [s.archivo, s]));
  for (const e of datos.etiquetas) {
    const sw = swing.get(e.archivo);
    if (!sw || sw.grupo !== grupo || !sw.medidas || sw.serie !== 'normal') continue;
    const m = MEDIDAS.find((x) => x.vista === sw.vista && x.id === e.medida);
    if (!m || typeof sw.medidas[m.id] !== 'number') continue;
    const k = `${e.archivo}|${e.medida}`;
    if (visto.has(k)) continue; // la segunda persona se usa solo para el acuerdo entre etiquetadores
    visto.add(k);
    if (!out.has(clave(m))) out.set(clave(m), []);
    out.get(clave(m)).push({ archivo: e.archivo, v: sw.medidas[m.id], sev: SEV[e.etiqueta], app: gravedadDeLaApp(sw, m), mano: sw.mano, golfista: sw.golfista });
  }
  return out;
}

/** Acuerdo entre etiquetadores: el techo de lo que se le puede pedir a la app. */
export function acuerdoEtiquetadores(etiquetas) {
  const por = new Map();
  for (const e of etiquetas) {
    const k = `${e.archivo}|${e.medida}`;
    if (!por.has(k)) por.set(k, new Map());
    if (!por.get(k).has(e.etiquetador)) por.get(k).set(e.etiquetador, e.etiqueta);
  }
  let n = 0, k = 0;
  for (const m of por.values()) {
    const v = [...m.values()];
    if (v.length >= 2) { n++; if (v[0] === v[1]) k++; }
  }
  return { n, k, acuerdo: n ? k / n : null, wilson95: n ? wilsonLower(k, n) : null };
}

/** Ruido por medida con las series `repet-*` y `camara-*` del grupo de calibración. */
export function ruidoPorMedida(datos) {
  const out = new Map();
  for (const m of MEDIDAS) {
    const sacar = (prefijo) => {
      const series = new Map();
      for (const s of datos.swings) {
        if (s.vista !== m.vista || !s.medidas || s.grupo !== CRITERIO.grupoCalibracion || !s.serie.startsWith(prefijo) || typeof s.medidas[m.id] !== 'number') continue;
        if (!series.has(s.serie)) series.set(s.serie, []);
        series.get(s.serie).push(valorDe(m, s.medidas[m.id]));
      }
      return ruidoDeSeries([...series.values()]);
    };
    const repet = sacar('repet-'), camara = sacar('camara-');
    const partes = [repet, camara].filter((x) => x !== null);
    const sd = partes.length ? Math.sqrt(partes.reduce((s, x) => s + x * x, 0)) : null;
    out.set(clave(m), { repetSd: repet, camaraSd: camara, sd, ruido: sd === null ? null : 2 * sd });
  }
  return out;
}

const matriz = (pares, f) => {
  const mt = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; // filas = etiqueta humana, columnas = lo que da la app
  for (const p of pares) mt[p.sev][f(p)]++;
  return mt;
};

/* ───────────── Informe ───────────── */

export function calibrar(datos, { grupo = CRITERIO.grupoCalibracion } = {}) {
  const pares = paresPorMedida(datos, grupo);
  const ruidos = ruidoPorMedida(datos);
  const niveles = new Map();
  const filas = MEDIDAS.map((m) => {
    const ps = pares.get(clave(m)) ?? [];
    const r = ruidos.get(clave(m));
    const franja = franjaMejorar(m.lados);
    const k = ps.filter((p) => p.app === p.sev).length;
    const fila = {
      medida: clave(m), n: ps.length, franjaMejorar: franja, ruido: r.ruido, ruidoRepetSd: r.repetSd, ruidoCamaraSd: r.camaraSd,
      coincidencia: ps.length ? { k, n: ps.length, frac: k / ps.length, wilson95: wilsonLower(k, ps.length) } : null,
      matriz: ps.length ? matriz(ps, (p) => p.app) : null,
      ruidoVsFranja: r.ruido !== null && franja ? r.ruido / franja : null,
      estado: null, propuesta: null,
    };
    fila.ruidoSirve = fila.ruidoVsFranja === null ? null : fila.ruidoVsFranja <= CRITERIO.ruidoMaxFraccion;
    if (grupo === CRITERIO.grupoCalibracion) {
      if (ps.length >= CRITERIO.minPropuesta) {
        const lados = proponerLados(ps, m.lados, m.abs);
        fila.propuesta = { lados, antes: exactitud(ps, m.lados, m.abs), despues: exactitud(ps, lados, m.abs), cambia: JSON.stringify(lados) !== JSON.stringify(m.lados) };
      } else fila.estado = ps.length ? `no se propone: ${ps.length} de ${CRITERIO.minPropuesta} swings etiquetados` : 'no medido';
    }
    // Dirección y mano
    const sws = datos.swings.filter((s) => s.grupo === grupo && s.vista === m.vista && s.serie === 'normal' && s.medidas && typeof s.medidas[m.id] === 'number');
    const pg = new Map();
    for (const s of sws) { if (!pg.has(s.golfista)) pg.set(s.golfista, { v: [], nivel: NIVEL[s.nivel] ?? null }); pg.get(s.golfista).v.push(valorDe(m, s.medidas[m.id])); }
    const g = [...pg.values()].filter((x) => x.nivel !== null);
    fila.direccion = { golfistas: g.length, rho: g.length >= 3 ? spearman(g.map((x) => x.nivel), g.map((x) => media(x.v))) : null, esperada: DIRECCION_ESPERADA[clave(m)] ?? null };
    fila.manos = {};
    for (const mano of ['diestro', 'zurdo']) {
      const v = sws.filter((s) => s.mano === mano).map((s) => valorDe(m, s.medidas[m.id]));
      fila.manos[mano] = v.length ? { n: v.length, media: redondear(media(v)), sd: v.length > 1 ? redondear(desviacion(v)) : null } : null;
    }
    niveles.set(clave(m), ps.length);
    return fila;
  });
  return { generado: new Date().toISOString(), grupo, criterio: CRITERIO, acuerdoEtiquetadores: acuerdoEtiquetadores(datos.etiquetas.filter((e) => datos.swings.find((s) => s.archivo === e.archivo)?.grupo === grupo)), medidas: filas };
}

/** Evaluación única del grupo `evaluacion` con límites ya fijados (`limites` = { 'vista:id': lados }). Una medida sin límites nuevos usa los actuales. */
export function evaluarConLimites(datos, limites) {
  const pares = paresPorMedida(datos, CRITERIO.grupoEvaluacion);
  const ruidos = ruidoPorMedida(datos);
  const filas = MEDIDAS.map((m) => {
    const ps = pares.get(clave(m)) ?? [];
    const lados = limites[clave(m)] ?? m.lados;
    const k = ps.filter((p) => clasificar(p.v, lados, m.abs) === p.sev).length;
    const franja = franjaMejorar(lados);
    const ruido = ruidos.get(clave(m)).ruido;
    const wil = ps.length ? wilsonLower(k, ps.length) : null;
    const coincide = ps.length ? k / ps.length : null;
    const ruidoOk = ruido !== null && franja ? ruido < franja * CRITERIO.ruidoMaxFraccion : null;
    let estado = 'no medido';
    if (ps.length) estado = coincide >= CRITERIO.coincidenciaMin && ruidoOk === true ? 'calibrada' : 'orientativa';
    return { medida: clave(m), n: ps.length, coincidencia: ps.length ? { k, n: ps.length, frac: coincide, wilson95: wil } : null, franjaMejorar: franja, ruido, ruidoOk, estado, lados };
  });
  return { generado: new Date().toISOString(), grupo: CRITERIO.grupoEvaluacion, criterio: CRITERIO, medidas: filas };
}

const pct = (x) => (x === null || x === undefined ? 'n/d' : (x * 100).toFixed(0) + ' %');
const num = (x) => (x === null || x === undefined ? 'n/d' : String(Math.round(x * 100) / 100));
const lado = (l) => `${l.dir === 'alto' ? '>' : '<'} ${l.bien}${l.corregir !== null ? ` (corregir ${l.dir === 'alto' ? '>' : '<'} ${l.corregir})` : ''}`;

export function aMarkdown(r, titulo) {
  const L = [`# ${titulo}`, '', `Generado: ${r.generado}. Grupo: **${r.grupo}**.`, ''];
  if (r.acuerdoEtiquetadores) {
    const a = r.acuerdoEtiquetadores;
    L.push(`**Acuerdo entre etiquetadores:** ${a.n ? `${a.k} de ${a.n} (${pct(a.acuerdo)}, Wilson 95 % ≥ ${pct(a.wilson95)})` : 'no medido (solo hay una persona o no hay etiquetas dobles)'}. Es el techo de lo que se le puede pedir a la app.`, '');
  }
  if (r.medidas[0]?.estado !== undefined && 'propuesta' in r.medidas[0]) {
    L.push('| Medida | n | Coincide con las etiquetas | Ruido (2 SD) | Franja «mejorar» | Ruido ÷ franja | Propuesta de límites (antes → después de coincidencia) |', '|---|---|---|---|---|---|---|');
    for (const f of r.medidas) {
      const c = f.coincidencia ? `${f.coincidencia.k}/${f.coincidencia.n} (${pct(f.coincidencia.frac)}, Wilson ≥ ${pct(f.coincidencia.wilson95)})` : 'no medido';
      const p = f.propuesta ? (f.propuesta.cambia ? `${f.propuesta.lados.map(lado).join(' y ')} (${pct(f.propuesta.antes)} → ${pct(f.propuesta.despues)})` : 'sin cambio') : f.estado;
      L.push(`| ${f.medida} | ${f.n} | ${c} | ${num(f.ruido)} | ${num(f.franjaMejorar)} | ${f.ruidoVsFranja === null ? 'n/d' : num(f.ruidoVsFranja)}${f.ruidoSirve === false ? ' ⚠ la franja es más angosta que el ruido: ensanchar o apagar' : ''} | ${p} |`);
    }
    L.push('', '### Dirección (golfista por golfista, Spearman contra el nivel: pro=0, bajo=1, medio=2, alto=3) y manos', '', '| Medida | golfistas | rho | dirección esperada (solo con respaldo verificado) | diestros | zurdos |', '|---|---|---|---|---|---|');
    for (const f of r.medidas) L.push(`| ${f.medida} | ${f.direccion.golfistas} | ${num(f.direccion.rho)} | ${f.direccion.esperada ?? 'sin estudio verificado'} | ${f.manos.diestro ? `${f.manos.diestro.media} ± ${f.manos.diestro.sd ?? 'n/d'} (n=${f.manos.diestro.n})` : 'n/d'} | ${f.manos.zurdo ? `${f.manos.zurdo.media} ± ${f.manos.zurdo.sd ?? 'n/d'} (n=${f.manos.zurdo.n})` : 'n/d'} |`);
  } else {
    L.push('| Medida | n | Coincide (k/n, Wilson 95 %) | Ruido ok | Estado |', '|---|---|---|---|---|');
    for (const f of r.medidas) L.push(`| ${f.medida} | ${f.n} | ${f.coincidencia ? `${f.coincidencia.k}/${f.coincidencia.n} (${pct(f.coincidencia.frac)}, ≥ ${pct(f.coincidencia.wilson95)})` : 'no medido'} | ${f.ruidoOk === null ? 'n/d' : f.ruidoOk ? 'sí' : 'no'} | **${f.estado}** |`);
  }
  L.push('', 'Criterio (fijado antes de evaluar): coincidir con la etiqueta humana en el 75 % o más y ruido (2 × SD) menor que la mitad de la franja de «mejorar». No se mueve para que algo pase.');
  return L.join('\n') + '\n';
}

/* ───────────── Programa principal ───────────── */

function main() {
  const a = Object.fromEntries(process.argv.slice(2).reduce((acc, v, i, arr) => (v.startsWith('--') ? [...acc, [v.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : '1']] : acc), []));
  if (!a.salida || !a.clips || !a.etiquetas) { console.error('Uso: node scripts/calibracion/calibrar.mjs --salida salida-app.json --clips clips.csv --etiquetas etiquetas.csv [--grupo calibracion] [--out informe.md] [--json informe.json]\n     node scripts/calibracion/calibrar.mjs ... --evaluar limites.json --una-sola-vez'); process.exit(2); }
  const clipsFilas = parseCsv(readFileSync(a.clips, 'utf8')).map((f) => ({ ...f }));
  const datos = unir({ salida: JSON.parse(readFileSync(a.salida, 'utf8')), clips: clipsFilas, etiquetas: parseCsv(readFileSync(a.etiquetas, 'utf8')) });
  if (a.evaluar) {
    if (!a['una-sola-vez']) { console.error('La evaluación del grupo `evaluacion` se hace UNA vez. Agrega --una-sola-vez para confirmarlo.'); process.exit(2); }
    const lock = `${a.evaluar}.evaluacion-hecha`;
    if (existsSync(lock)) { console.error(`Ya se evaluó con estos límites (existe ${lock}). Una segunda mirada al grupo de evaluación la invalida.`); process.exit(3); }
    const r = evaluarConLimites(datos, JSON.parse(readFileSync(a.evaluar, 'utf8')));
    writeFileSync(lock, `${r.generado}\n`);
    emitir(r, a, 'Evaluación del 30 % (una sola vez)');
    return;
  }
  const grupo = a.grupo ?? CRITERIO.grupoCalibracion;
  if (grupo === CRITERIO.grupoEvaluacion) { console.error('El grupo `evaluacion` no se abre para calibrar. Usa --evaluar limites.json --una-sola-vez al final.'); process.exit(2); }
  emitir(calibrar(datos, { grupo }), a, 'Calibración con el 70 %');
}

function emitir(r, a, titulo) {
  const md = aMarkdown(r, titulo);
  if (a.out) writeFileSync(a.out, md); else console.log(md);
  if (a.json) writeFileSync(a.json, JSON.stringify(r, null, 2));
  if (a.out) console.log(`Listo: ${a.out}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
