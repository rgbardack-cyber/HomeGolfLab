import { describe, it, expect } from 'vitest';
import { cuadroDe, elegirFps, inicioDeslizador, marcaDeTiro, armarSwing, armarTiro } from './exportar-salida-app.mjs';
import { parseCsv, evaluar, anguloDeMarca } from './medir.mjs';

describe('cuadroDe', () => {
  it('convierte milisegundos de video en número de cuadro', () => {
    expect(cuadroDe(0, 60)).toBe(0);
    expect(cuadroDe(1000, 60)).toBe(60);
    expect(cuadroDe(1666.7, 60)).toBe(100);
    expect(cuadroDe(8010, 59.95)).toBe(480);
    expect(cuadroDe(500, 30)).toBe(15);
  });
});

describe('fps y arranque del deslizador', () => {
  it('elige 30 o 60 según los fps del archivo', () => {
    expect(elegirFps(59.94)).toBe('60');
    expect(elegirFps(60)).toBe('60');
    expect(elegirFps(30)).toBe('30');
    expect(elegirFps(29.97)).toBe('30');
  });
  it('arranca 0,3 s antes de la bola quieta, en pasos de 0,1 s, sin bajar de 0', () => {
    expect(inicioDeslizador(600, 60)).toBe(9.7);
    expect(inicioDeslizador(30, 60)).toBe(0.2);
    expect(inicioDeslizador(5, 60)).toBe(0);
    expect(inicioDeslizador(0, 30)).toBe(0);
  });
});

describe('marcaDeTiro', () => {
  const filas = parseCsv('archivo,cuadro1,x1,y1,sin_marca\ndriver-01.mov,100,0.5,0.8,\nwedge-01.mov,,,,1\ndificil-01.mov,50,0.4,0.7,0\n');
  it('devuelve dónde tocar la bola', () => {
    expect(marcaDeTiro(filas, 'driver-01.mov')).toEqual({ cuadro1: 100, x1: 0.5, y1: 0.8, sinMarca: false });
    expect(marcaDeTiro(filas, 'DRIVER-01.MOV')).not.toBeNull();
  });
  it('null si no hay fila, si es sin_marca o si faltan datos', () => {
    expect(marcaDeTiro(filas, 'hierro7-09.mov')).toBeNull();
    expect(marcaDeTiro(filas, 'wedge-01.mov')).toBeNull();
  });
  it('lee decimales con coma cuando el CSV usa punto y coma', () => {
    const f = parseCsv('archivo;cuadro1;x1;y1;sin_marca\nd.mov;100;0,5;0,8;\n');
    expect(marcaDeTiro(f, 'd.mov')).toMatchObject({ x1: 0.5, y1: 0.8 });
  });
});

describe('armarSwing', () => {
  const result = { view: 'atras', times: { address: 183.3, top: 866.7, impact: 1166.7 } };
  it('pasa los instantes de la app a números de cuadro', () => {
    expect(armarSwing('swing-01.mov', result, 60).swing).toEqual({ vista: 'atras', inicio: 11, tope: 52, impacto: 70 });
  });
  it('entrega también las medidas, lo que dijo la app y la nota (para calibrar)', () => {
    const r = armarSwing('a.mov', { ...result, score: 81, lefty: true, metrics: { tempoRatio: 2.6, shoulderTurnDeg: 88 }, feedback: [{ key: 'tempo', severity: 'good', title: 'x' }, { key: 'head', severity: 'improve', title: 'y' }] }, 60);
    expect(r.medidas).toEqual({ tempoRatio: 2.6, shoulderTurnDeg: 88 });
    expect(r.observaciones).toEqual([{ clave: 'tempo', gravedad: 'good' }, { clave: 'head', gravedad: 'improve' }]);
    expect(r.puntuacion).toBe(81);
    expect(r.zurdo).toBe(true);
  });
  it('un error de la app (texto) o un resultado sin tiempos no inventa eventos', () => {
    expect(armarSwing('a.mov', 'no_swing', 60)).toEqual({ archivo: 'a.mov', swing: null, error: 'no_swing' });
    expect(armarSwing('a.mov', null, 60).swing).toBeNull();
    expect(armarSwing('a.mov', { view: 'frente' }, 60).swing).toBeNull();
  });
});

describe('armarTiro', () => {
  const res = { released: true, points: [{ t: 1666.7, x: 0.5, y: 0.8, source: 'detected' }, { t: 1733.4, x: 0.52, y: 0.7, source: 'estimated' }] };
  it('arma ballTracking con cuadros, ángulo y estado', () => {
    const r = armarTiro('driver-01.mov', res, { detected: 1, launchAngleDeg: 12.3 }, 60);
    expect(r.ballTracking).toMatchObject({ detectado: true, released: true, launchAngleDeg: 12.3 });
    expect(r.ballTracking.puntos).toEqual([{ cuadro: 100, x: 0.5, y: 0.8, source: 'detected' }, { cuadro: 104, x: 0.52, y: 0.7, source: 'estimated' }]);
  });
  it('sin resultado: no detectado, sin puntos', () => {
    expect(armarTiro('a.mov', null, null, 60).ballTracking).toMatchObject({ detectado: false, puntos: [] });
    expect(armarTiro('a.mov', { points: [], released: false }, { detected: 0, launchAngleDeg: null }, 60).ballTracking.detectado).toBe(false);
  });
});

describe('la salida alimenta a medir.mjs', () => {
  it('un swing y un tiro exportados se miden contra sus marcas', () => {
    const marcas = parseCsv([
      'archivo,aspecto,cuadro1,x1,y1,cuadro2,x2,y2,sin_marca,vista,inicio,tope,impacto',
      'driver-01.mov,0.5625,100,0.5,0.8,104,0.52,0.7,,,,,',
      'swing-01.mov,0.5625,,,,,,,,atras,11,52,70',
    ].join('\n'));
    const salida = {
      clips: [
        armarTiro('driver-01.mov', { released: true, points: [100, 101, 102, 103, 104].map((c, i) => ({ t: (c / 60) * 1000, x: 0.5 + 0.005 * i, y: 0.8 - 0.025 * i, source: 'detected' })) }, { detected: 5, launchAngleDeg: anguloDeMarca({ x1: 0.5, y1: 0.8, x2: 0.52, y2: 0.7 }, 0.5625) }, 60),
        armarSwing('swing-01.mov', { view: 'atras', times: { address: (11 / 60) * 1000, top: (52 / 60) * 1000, impact: (70 / 60) * 1000 } }, 60),
      ],
    };
    const r = evaluar({ referencias: [], marcas, salida });
    expect(r.swings).toHaveLength(1);
    expect(r.swings[0]).toMatchObject({ archivo: 'swing-01.mov', estado: 'medido', vistaOk: true, eventosOk: true });
    expect(r.tiros).toHaveLength(1);
    expect(r.tiros[0]).toMatchObject({ archivo: 'driver-01.mov', estado: 'medido', detectado: true, puntosMarcados: 2, puntosAcertados: 2 });
    expect(Math.abs(r.tiros[0].errorGrados)).toBeLessThanOrEqual(2);
  });
});
