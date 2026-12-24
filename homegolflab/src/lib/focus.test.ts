import { describe, expect, it } from 'vitest';
import { tiltSpread, type TandaSwing } from './focus';
import type { SwingResult } from './swing';

const s = (view: 'atras' | 'frente', spineAddressDeg: number, extra: TandaSwing = {}): TandaSwing =>
  ({ swing: { view, metrics: { spineAddressDeg } } as unknown as SwingResult, date: '2026-12-27', club: '7i', ...extra });

describe('repetición de la inclinación', () => {
  const now = s('atras', 30);
  it('pide al menos 3 swings desde atrás', () => {
    expect(tiltSpread([now, s('atras', 32), s('frente', 5)], now)).toBeNull();
  });
  it('no mezcla días ni palos', () => {
    const list = [now, s('atras', 32), s('atras', 34), s('atras', 60, { date: '2026-12-26' }), s('atras', 10, { club: 'D' })];
    expect(tiltSpread(list, now)).toEqual({ n: 3, sd: 2 });
  });
  it('una tanda guardada junta solo se compara consigo misma', () => {
    const t = s('atras', 30, { batchId: 'a' });
    const list = [t, s('atras', 32, { batchId: 'a' }), s('atras', 34, { batchId: 'a' }), s('atras', 60, { batchId: 'b' }), s('atras', 10)];
    expect(tiltSpread(list, t)).toEqual({ n: 3, sd: 2 });
  });
});
