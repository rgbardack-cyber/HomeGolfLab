import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { publicTerms, termsAccepted, TERMS_VERSION } from './terms';

describe('términos de uso', () => {
  it('pide aceptar si no hay registro o es de una versión anterior', () => {
    expect(termsAccepted(null)).toBe(false);
    expect(termsAccepted({ acceptedAt: 'x', version: TERMS_VERSION - 1 })).toBe(false);
    expect(termsAccepted({ acceptedAt: 'x', version: TERMS_VERSION })).toBe(true);
  });
  it('no muestra las notas internas y conserva el aviso de exactitud', () => {
    const shown = publicTerms(readFileSync(new URL('../../docs/legal/terminos-de-uso.md', import.meta.url), 'utf8'));
    expect(shown).not.toMatch(/Nota interna|Decisión de Ryan|\[BORRADOR|Versión de trabajo/);
    expect(shown).toContain('no son 100 % exactas');
  });
});
