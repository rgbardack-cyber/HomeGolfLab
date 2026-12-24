import type { SwingResult } from './swing';

/** Un swing de la tanda en vivo, listo para guardar. Todos los de una tanda comparten `batchId`. */
export interface LiveSessionPayload {
  type: 'swing';
  live: true;
  batchId: string;
  score: number;
  tempoRatio: number;
  swing: SwingResult;
}

/** Todos los swings de la tanda, del más viejo al más nuevo (la lista llega al revés), para guardarlos en ese orden. */
export function liveSessionPayloads(list: SwingResult[], batchId: string = crypto.randomUUID()): LiveSessionPayload[] {
  return [...list].reverse().map((r) => ({ type: 'swing', live: true, batchId, score: r.score, tempoRatio: r.metrics.tempoRatio, swing: r }));
}

/**
 * Cierra la sesión en vivo: devuelve lo que hay que guardar y VACÍA la lista, de modo que un segundo
 * llamado (doble toque en "Terminar", o terminar y volver a iniciar) no guarda lo mismo otra vez
 * ni arrastra los swings de la sesión anterior (#18).
 */
export function drainLiveSwings(ref: { current: SwingResult[] }): LiveSessionPayload[] {
  const list = ref.current;
  ref.current = [];
  return liveSessionPayloads(list);
}
