import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  MEDIDAS, CRITERIO, clasificar, franjaMejorar, desviacion, ruidoDeSeries, spearman, proponerLados, unir, calibrar, evaluarConLimites,
  acuerdoEtiquetadores, paresPorMedida, aMarkdown,
} from './calibrar.mjs';
import { parseCsv } from '../validacion/medir.mjs';

// Datos sintéticos con una semilla fija: nada de esto viene de un golfista real.
const lcg = (seed) => () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const medida = (vista, id) => MEDIDAS.find((m) => m.vista === vista && m.id === id);
const sevApp = (sev) => ['good', 'improve', 'fix'][sev];

describe('clasificar y franja', () => {
  const tempo = medida('frente', 'tempoRatio');
  it('aplica los límites actuales de tempo (swing.ts: 2,3 a 3,7 bien; 1,3 y 5,0 corregir)', () => {
    const c = (v) => clasificar(v, tempo.lados);
    expect([c(3.0), c(2.3), c(3.7), c(2.0), c(1.2), c(4.5), c(5.1)]).toEqual([0, 0, 0, 1, 2, 1, 2]);
  });
  it('un lado sin «corregir» nunca da 2, y abs juzga el valor absoluto', () => {
    expect(clasificar(150, medida('frente', 'leadArmDeg').lados)).toBe(0);
    expect(clasificar(100, medida('frente', 'leadArmDeg').lados)).toBe(1);
    expect(clasificar(-20, medida('atras', 'spineImpactChangeDeg').lados, true)).toBe(2);
    expect(clasificar(-5, medida('atras', 'spineImpactChangeDeg').lados, true)).toBe(0);
  });
  it('franja de «mejorar»: la más angosta de las cerradas; null si ninguna lado tiene «corregir»', () => {
    expect(franjaMejorar(tempo.lados)).toBeCloseTo(1.0, 5);
    expect(franjaMejorar(medida('frente', 'hipTurnDeg').lados)).toBeNull();
    expect(franjaMejorar(medida('atras', 'hipAdvancePct').lados)).toBe(8);
  });
});

describe('estadística', () => {
  it('desviación estándar y ruido combinado de series', () => {
    expect(desviacion([1])).toBeNull();
    expect(desviacion([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2.138, 2);
    expect(ruidoDeSeries([[1, 3], [10, 12]])).toBeCloseTo(Math.SQRT2, 5);
    expect(ruidoDeSeries([[5]])).toBeNull();
  });
  it('Spearman: monótona = 1, inversa = -1, empates con rangos medios, pocos datos = null', () => {
    expect(spearman([1, 2, 3, 4], [10, 20, 30, 40])).toBeCloseTo(1, 5);
    expect(spearman([1, 2, 3, 4], [40, 30, 20, 10])).toBeCloseTo(-1, 5);
    expect(spearman([1, 1, 2, 2], [1, 2, 3, 4])).toBeGreaterThan(0.8);
    expect(spearman([1, 2], [1, 2])).toBeNull();
    expect(spearman([1, 2, 3], [5, 5, 5])).toBeNull();
  });
  it('acuerdo entre etiquetadores: solo cuenta los pares con dos personas', () => {
    const e = [
      { archivo: 'a', medida: 'm', etiqueta: 'bien', etiquetador: 'E1' }, { archivo: 'a', medida: 'm', etiqueta: 'bien', etiquetador: 'E2' },
      { archivo: 'b', medida: 'm', etiqueta: 'bien', etiquetador: 'E1' }, { archivo: 'b', medida: 'm', etiqueta: 'mejorar', etiquetador: 'E2' },
      { archivo: 'c', medida: 'm', etiqueta: 'bien', etiquetador: 'E1' },
    ];
    expect(acuerdoEtiquetadores(e)).toMatchObject({ n: 2, k: 1, acuerdo: 0.5 });
    expect(acuerdoEtiquetadores([]).acuerdo).toBeNull();
  });
});

describe('propuesta de límites', () => {
  it('recupera los límites de una regla distinta a la actual (giro de hombros: bien 70, corregir 50)', () => {
    const r = lcg(7);
    const verdad = [{ dir: 'bajo', bien: 70, corregir: 50 }];
    const pares = Array.from({ length: 80 }, () => { const v = 30 + r() * 70; return { v, sev: clasificar(v, verdad) }; });
    const actual = medida('frente', 'shoulderTurnDeg').lados;
    const [l] = proponerLados(pares, actual);
    expect(l.bien).toBeGreaterThan(66); expect(l.bien).toBeLessThan(74);
    expect(l.corregir).toBeGreaterThan(46); expect(l.corregir).toBeLessThan(54);
    const acc = (ls) => pares.filter((p) => clasificar(p.v, ls) === p.sev).length / pares.length;
    expect(acc([l])).toBeGreaterThanOrEqual(acc(actual));
    expect(acc([l])).toBeGreaterThan(0.95);
  });
  it('un lado que no tiene «corregir» sigue sin tenerlo', () => {
    const pares = [10, 20, 30, 40, 50, 60].map((v) => ({ v, sev: v > 35 ? 1 : 0 }));
    const [l] = proponerLados(pares, [{ dir: 'alto', bien: 25, corregir: null }]);
    expect(l.corregir).toBeNull();
    expect(l.bien).toBeGreaterThan(30); expect(l.bien).toBeLessThan(40);
  });
  it('con etiquetas que ya coinciden con los límites actuales no los mueve', () => {
    const actual = medida('atras', 'hipAdvancePct').lados;
    const r = lcg(3);
    const pares = Array.from({ length: 40 }, () => { const v = r() * 30; return { v, sev: clasificar(v, actual) }; });
    expect(proponerLados(pares, actual)).toEqual(actual);
  });
});

/** Un conjunto sintético completo: tempo de frente, golfistas, series de ruido y etiquetas con una regla verdadera distinta de la actual. */
function conjunto({ ruidoSd = 0.05 } = {}) {
  const r = lcg(11);
  const verdad = [{ dir: 'bajo', bien: 2.0, corregir: 1.2 }, { dir: 'alto', bien: 3.4, corregir: 4.5 }];
  const tempo = medida('frente', 'tempoRatio');
  const clips = [], salidaClips = [], etiquetas = [];
  const agregar = (archivo, golfista, mano, nivel, serie, grupo, valor, etiquetar) => {
    clips.push({ archivo, golfista, mano, nivel, vista: 'frente', serie, grupo });
    const sev = clasificar(valor, tempo.lados);
    salidaClips.push({ archivo, swing: { vista: 'frente', inicio: 1, tope: 2, impacto: 3 }, medidas: { tempoRatio: valor }, observaciones: [{ clave: 'tempo', gravedad: sevApp(sev) }] });
    if (etiquetar) etiquetas.push({ archivo, medida: 'tempoRatio', etiqueta: ['bien', 'mejorar', 'corregir'][clasificar(valor, verdad)], etiquetador: 'E1' });
  };
  const golf = [['G01', 'zurdo', 'pro'], ['G02', 'diestro', 'bajo'], ['G03', 'diestro', 'medio'], ['G04', 'zurdo', 'alto'], ['G05', 'diestro', 'medio'], ['G06', 'zurdo', 'bajo']];
  golf.forEach(([g, mano, nivel], gi) => {
    const grupo = gi < 4 ? 'calibracion' : 'evaluacion';
    for (let i = 0; i < 10; i++) agregar(`swing-${g}-frente-${i}.mp4`, g, mano, nivel, 'normal', grupo, 1.4 + r() * 3.4 + gi * 0.0, true);
  });
  for (const s of ['A', 'B']) for (let i = 0; i < 10; i++) agregar(`swing-G01-frente-r${s}${i}.mp4`, 'G01', 'zurdo', 'pro', `repet-${s}`, 'calibracion', 2.8 + (r() - 0.5) * ruidoSd * 3.46, false);
  return { salida: { clips: salidaClips }, clips, etiquetas };
}

describe('calibrar: de punta a punta con datos sintéticos', () => {
  it('mide el ruido, la coincidencia de la app y propone límites SOLO con el grupo de calibración', () => {
    const datos = unir(conjunto());
    const rep = calibrar(datos);
    const f = rep.medidas.find((m) => m.medida === 'frente:tempoRatio');
    expect(rep.grupo).toBe('calibracion');
    expect(f.n).toBe(40); // 4 golfistas × 10; los 20 de evaluación no entran
    expect(f.ruido).toBeGreaterThan(0.06); expect(f.ruido).toBeLessThan(0.14); // 2 × SD ≈ 0,1
    expect(f.ruidoVsFranja).toBeLessThan(0.15); expect(f.ruidoSirve).toBe(true);
    expect(f.coincidencia.n).toBe(40);
    expect(f.coincidencia.frac).toBeLessThan(1); // la app no coincide siempre: su regla no es la verdadera
    expect(f.propuesta.cambia).toBe(true);
    expect(f.propuesta.despues).toBeGreaterThan(f.propuesta.antes);
    const bajo = f.propuesta.lados.find((l) => l.dir === 'bajo'), alto = f.propuesta.lados.find((l) => l.dir === 'alto');
    expect(bajo.bien).toBeGreaterThan(1.8); expect(bajo.bien).toBeLessThan(2.2);
    expect(alto.bien).toBeGreaterThan(3.2); expect(alto.bien).toBeLessThan(3.6);
  });

  it('una medida sin etiquetas queda «no medido», y con pocos swings no se propone nada', () => {
    const rep = calibrar(unir(conjunto()));
    expect(rep.medidas.find((m) => m.medida === 'frente:shoulderTurnDeg').estado).toBe('no medido');
    const poco = conjunto();
    poco.etiquetas = poco.etiquetas.slice(0, 5);
    const f = calibrar(unir(poco)).medidas.find((m) => m.medida === 'frente:tempoRatio');
    expect(f.propuesta).toBeNull();
    expect(f.estado).toMatch(/no se propone/);
  });

  it('si el ruido es mayor que la franja de «mejorar», lo marca para ensanchar o apagar', () => {
    const f = calibrar(unir(conjunto({ ruidoSd: 0.6 }))).medidas.find((m) => m.medida === 'frente:tempoRatio');
    expect(f.ruidoSirve).toBe(false);
    expect(aMarkdown(calibrar(unir(conjunto({ ruidoSd: 0.6 }))), 't')).toMatch(/más angosta que el ruido/);
  });

  it('informa la dirección contra el nivel y compara diestros con zurdos', () => {
    const f = calibrar(unir(conjunto())).medidas.find((m) => m.medida === 'frente:tempoRatio');
    expect(f.direccion.golfistas).toBe(4);
    expect(f.manos.diestro.n).toBe(20); expect(f.manos.zurdo.n).toBe(20);
  });
});

describe('evaluación única del 30 %', () => {
  const limites = { 'frente:tempoRatio': [{ dir: 'bajo', bien: 2.0, corregir: 1.2 }, { dir: 'alto', bien: 3.4, corregir: 4.5 }] };
  it('con los límites buenos y poco ruido la medida queda «calibrada»; mide solo el grupo de evaluación', () => {
    const r = evaluarConLimites(unir(conjunto()), limites);
    const f = r.medidas.find((m) => m.medida === 'frente:tempoRatio');
    expect(r.grupo).toBe('evaluacion');
    expect(f.n).toBe(20);
    expect(f.coincidencia.frac).toBe(1);
    expect(f.estado).toBe('calibrada');
  });
  it('con ruido alto queda «orientativa» aunque coincida; con límites malos también', () => {
    expect(evaluarConLimites(unir(conjunto({ ruidoSd: 0.6 })), limites).medidas.find((m) => m.medida === 'frente:tempoRatio').estado).toBe('orientativa');
    const malos = { 'frente:tempoRatio': [{ dir: 'bajo', bien: 3.0, corregir: 2.9 }, { dir: 'alto', bien: 3.1, corregir: 3.2 }] };
    expect(evaluarConLimites(unir(conjunto()), malos).medidas.find((m) => m.medida === 'frente:tempoRatio').estado).toBe('orientativa');
  });
  it('una medida sin etiquetas en el grupo de evaluación queda «no medido»', () => {
    expect(evaluarConLimites(unir(conjunto()), limites).medidas.find((m) => m.medida === 'atras:kneeFlexDeg').estado).toBe('no medido');
  });
});

describe('guardas del programa (el grupo de evaluación no se abre antes de tiempo)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'hgl-calib-'));
  const c = conjunto();
  const csv = (filas) => [Object.keys(filas[0]).join(','), ...filas.map((f) => Object.values(f).join(','))].join('\n');
  writeFileSync(join(dir, 'salida.json'), JSON.stringify(c.salida));
  writeFileSync(join(dir, 'clips.csv'), csv(c.clips));
  writeFileSync(join(dir, 'etiquetas.csv'), csv(c.etiquetas));
  writeFileSync(join(dir, 'limites.json'), JSON.stringify({ 'frente:tempoRatio': [{ dir: 'bajo', bien: 2.0, corregir: 1.2 }, { dir: 'alto', bien: 3.4, corregir: 4.5 }] }));
  const base = ['scripts/calibracion/calibrar.mjs', '--salida', join(dir, 'salida.json'), '--clips', join(dir, 'clips.csv'), '--etiquetas', join(dir, 'etiquetas.csv')];
  const correr = (...extra) => spawnSync(process.execPath, [...base, ...extra], { encoding: 'utf8' });

  it('--grupo evaluacion se rechaza al calibrar', () => {
    const r = correr('--grupo', 'evaluacion');
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/no se abre para calibrar/);
  });
  it('--evaluar exige --una-sola-vez', () => {
    expect(correr('--evaluar', join(dir, 'limites.json')).status).toBe(2);
  });
  it('la evaluación se hace una vez: la segunda queda bloqueada', () => {
    const una = correr('--evaluar', join(dir, 'limites.json'), '--una-sola-vez', '--out', join(dir, 'eval.md'));
    expect(una.status).toBe(0);
    expect(existsSync(join(dir, 'limites.json.evaluacion-hecha'))).toBe(true);
    expect(readFileSync(join(dir, 'eval.md'), 'utf8')).toMatch(/calibrada/);
    const dos = correr('--evaluar', join(dir, 'limites.json'), '--una-sola-vez');
    expect(dos.status).toBe(3);
  });
  it('la calibración normal corre y escribe el informe', () => {
    const r = correr('--out', join(dir, 'cal.md'), '--json', join(dir, 'cal.json'));
    expect(r.status).toBe(0);
    expect(JSON.parse(readFileSync(join(dir, 'cal.json'), 'utf8')).grupo).toBe('calibracion');
  });
});

describe('las medidas del script son las del inventario', () => {
  const inventario = readFileSync('docs/calibracion/inventario-rangos.md', 'utf8');
  it('cada id de MEDIDAS aparece en inventario-rangos.md', () => {
    for (const m of MEDIDAS) expect(inventario, `${m.vista}:${m.id}`).toContain('`' + m.id + '`');
  });
  it('los límites del script coinciden con swing.ts (TEMPO y SPINE_SIDE)', () => {
    const swing = readFileSync('src/lib/swing.ts', 'utf8');
    expect(swing).toMatch(/TEMPO = \{ fastOk: 2\.3, slowOk: 3\.7, fastBad: 1\.3, slowBad: 5\.0 \}/);
    expect(swing).toMatch(/SPINE_SIDE = \[15, 22\]/);
    const t = medida('frente', 'tempoRatio').lados;
    expect([t[0].bien, t[0].corregir, t[1].bien, t[1].corregir]).toEqual([2.3, 1.3, 3.7, 5.0]);
    expect(medida('frente', 'spineChangeDeg').lados[0]).toMatchObject({ bien: 15, corregir: 22 });
  });
  it('el criterio escrito en el protocolo es el del script', () => {
    const protocolo = readFileSync('docs/calibracion/protocolo-calibracion.md', 'utf8');
    expect(protocolo).toMatch(/75 % o más/);
    expect(CRITERIO.coincidenciaMin).toBe(0.75);
    expect(CRITERIO.ruidoMaxFraccion).toBe(0.5);
  });
  it('parseCsv de medir.mjs lee los CSV con la forma documentada', () => {
    const [f] = parseCsv('archivo,golfista,mano,vista,serie,grupo\nswing-G01-atras-01.mp4,G01,zurdo,atras,normal,calibracion\n');
    expect(f).toMatchObject({ golfista: 'G01', grupo: 'calibracion' });
  });
});

describe('paresPorMedida', () => {
  it('«no hay mensaje de la app» cuenta como bien, y la segunda etiqueta de otra persona no duplica el par', () => {
    const datos = unir({
      salida: { clips: [{ archivo: 'a.mp4', swing: { vista: 'atras' }, medidas: { hipTopPct: 3 }, observaciones: [] }] },
      clips: [{ archivo: 'a.mp4', golfista: 'G01', mano: 'zurdo', vista: 'atras', serie: 'normal', grupo: 'calibracion' }],
      etiquetas: [{ archivo: 'a.mp4', medida: 'hipTopPct', etiqueta: 'bien', etiquetador: 'E1' }, { archivo: 'a.mp4', medida: 'hipTopPct', etiqueta: 'mejorar', etiquetador: 'E2' }, { archivo: 'a.mp4', medida: 'hipTopPct', etiqueta: '', etiquetador: 'E3' }],
    });
    const p = paresPorMedida(datos, 'calibracion').get('atras:hipTopPct');
    expect(p).toHaveLength(1);
    expect(p[0]).toMatchObject({ sev: 0, app: 0 });
  });
});
