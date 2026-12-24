import { describe, expect, it } from 'vitest';
import { tiltSpread } from './focus';
import type { SwingResult } from './swing';

const s = (view: 'atras' | 'frente', spineAddressDeg: number) => ({ swing: { view, metrics: { spineAddressDeg } } as unknown as SwingResult });

describe('repetición de la inclinación', () => {
  it('pide al menos 3 swings desde atrás', () => {
    expect(tiltSpread([s('atras', 30), s('atras', 32), s('frente', 5)])).toBeNull();
  });
  it('usa solo los 5 más recientes desde atrás', () => {
    expect(tiltSpread([s('atras', 30), s('frente', 2), s('atras', 32), s('atras', 34)])).toEqual({ n: 3, sd: 2 });
    expect(tiltSpread([...Array(5).fill(s('atras', 30)), s('atras', 60)])).toEqual({ n: 5, sd: 0 });
  });
});
