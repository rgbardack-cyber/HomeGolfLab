/**
 * Enfoque en dos medidas (decisión de Ryan, 24 dic 2026): el swing muestra SOLO el tempo (de frente) y la
 * inclinación del tronco (desde atrás), sin nota. La nota y las demás medidas se siguen calculando y guardando;
 * poner `FOCUS_ONLY` en false las vuelve a mostrar.
 */
import type { SwingResult } from './swing';
import { HIDDEN_FEATURE_BADGES, SWING_ONLY } from './features';

export const FOCUS_ONLY: boolean = true;

/** Medallas que dependen de la nota: con el enfoque activo no se muestran ni se otorgan. */
export const SCORE_BADGES: readonly string[] = ['score_80', 'score_90', 'improved'];
export const badgeVisible = (id: string): boolean =>
  (!FOCUS_ONLY || !SCORE_BADGES.includes(id)) && (!SWING_ONLY || !HIDDEN_FEATURE_BADGES.includes(id));

/**
 * Referencias ORIENTATIVAS: Keogh, Bradshaw, Hume y otros, ISBS 2007 (video 2D, hierro, 10 golfistas de
 * hándicap 0–1). Muestra pequeña y sin validar contra la forma de medir de esta app.
 */
export const REF = { backswingSec: 0.8, downswingSec: 0.29, addressDeg: 33 } as const;

/** Swings desde atrás necesarios para hablar de repetición, y cuántos se miran. */
export const MIN_REPEAT = 3, MAX_REPEAT = 5;

/** Desviación estándar de la inclinación al inicio en los últimos swings desde atrás (más reciente primero). */
export function tiltSpread(sessions: { swing?: SwingResult }[]): { n: number; sd: number } | null {
  const xs: number[] = [];
  for (const s of sessions) {
    if (s.swing?.view === 'atras') xs.push(s.swing.metrics.spineAddressDeg);
    if (xs.length === MAX_REPEAT) break;
  }
  if (xs.length < MIN_REPEAT) return null;
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / (xs.length - 1));
  return { n: xs.length, sd: Math.round(sd * 10) / 10 };
}
