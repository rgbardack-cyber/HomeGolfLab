import { describe, expect, it } from 'vitest';
import { drainLiveSwings, liveSessionPayloads } from './liveSession';
import { computeStats } from './badges';
import type { SwingResult } from './swing';

const sw = (score: number, tempoRatio = 3): SwingResult => ({ score, metrics: { tempoRatio } } as unknown as SwingResult);

describe('sesión en vivo (#18: no guardar dos veces ni arrastrar swings)', () => {
  it('sin swings no hay nada que guardar', () => {
    expect(liveSessionPayloads([])).toEqual([]);
    expect(drainLiveSwings({ current: [] })).toEqual([]);
  });

  it('guarda todos los swings de la tanda, del más viejo al más nuevo y con el mismo batchId', () => {
    const p = liveSessionPayloads([sw(60), sw(82, 2.8), sw(70)], 't1');
    expect(p.map((x) => x.score)).toEqual([70, 82, 60]);
    expect(p.every((x) => x.batchId === 't1' && x.live)).toBe(true);
  });

  it('una tanda cuenta como una sola sesión para rachas y medallas', () => {
    const list = liveSessionPayloads([sw(1), sw(2), sw(3)], 't1').map((x) => ({ ...x, mode: 'casa' as const, date: '2026-12-27' }));
    expect(computeStats(list, '2026-12-27')).toMatchObject({ total: 1, swing: 1, live: 1 });
  });

  it('es idempotente: dos cierres seguidos (doble toque) guardan una sola vez', () => {
    const ref = { current: [sw(75), sw(80)] };
    expect(drainLiveSwings(ref)).toHaveLength(2);
    expect(drainLiveSwings(ref)).toEqual([]);
    expect(ref.current).toEqual([]);
  });

  it('una sesión nueva empieza vacía: no arrastra la anterior', () => {
    const ref = { current: [sw(90)] };
    drainLiveSwings(ref);
    ref.current = [sw(50), ...ref.current];
    expect(drainLiveSwings(ref).map((x) => x.score)).toEqual([50]);
  });
});
