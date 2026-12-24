/**
 * Aceptación de los términos la primera vez que se abre la app (Ryan, 24 dic 2026). El texto sale de
 * `docs/legal/terminos-de-uso.md`; si cambia de forma importante, subir `TERMS_VERSION` para que se vuelva a aceptar.
 */
export const TERMS_VERSION = 1;
export interface TermsAcceptance { acceptedAt: string; version: number }
export const termsAccepted = (a: TermsAcceptance | null | undefined): boolean => !!a && a.version >= TERMS_VERSION;

/** Quita las notas internas del borrador antes de mostrarlo al usuario. */
export const publicTerms = (md: string): string =>
  md
    .split('\n')
    .filter((l) => !l.startsWith('**Nota interna') && !l.startsWith('Versión de trabajo'))
    .join('\n')
    .replace(/ ?\[(BORRADOR|Decisión de Ryan)[^\]]*\]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
