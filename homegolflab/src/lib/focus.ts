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

/** Swings desde atrás necesarios para hablar de repetición. */
export const MIN_REPEAT = 3;

/** Lo que dice a qué tanda pertenece un swing guardado. */
export interface TandaSwing { swing?: SwingResult; date?: string; club?: string; batchId?: string }

/**
 * Desviación estándar de la inclinación al inicio en la MISMA tanda que `current`, solo swings desde atrás. Tanda: los
 * swings guardados juntos (`batchId`, en vivo o un video con varios) o, en videos subidos uno por uno, mismo día y palo.
 */
export function tiltSpread(sessions: TandaSwing[], current: TandaSwing): { n: number; sd: number } | null {
  const same = (s: TandaSwing) => (current.batchId ? s.batchId === current.batchId : !s.batchId && s.date === current.date && s.club === current.club);
  const xs = sessions.filter((s) => same(s) && s.swing?.view === 'atras').map((s) => s.swing!.metrics.spineAddressDeg);
  if (xs.length < MIN_REPEAT) return null;
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / (xs.length - 1));
  return { n: xs.length, sd: Math.round(sd * 10) / 10 };
}
