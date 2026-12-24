import { useState } from 'react';
import raw from '../../docs/legal/terminos-de-uso.md?raw';
import { Button, Card } from '@/components/ui';
import { publicTerms } from '@/lib/terms';
import { useStore } from '@/store';
import { useT } from '@/i18n';

const LINES = publicTerms(raw).split('\n').filter(Boolean);
const plain = (s: string) => s.replace(/\*\*|`/g, '');

/** Texto de los términos (solo en español: es el que revisa el abogado). */
export function TermsText() {
  return (
    <div lang="es" className="space-y-2 text-sm text-muted-foreground">
      {LINES.map((l, i) =>
        l.startsWith('#') ? <h3 key={i} className="font-semibold text-foreground pt-2">{plain(l.replace(/^#+ /, ''))}</h3>
        : l.startsWith('- ') ? <p key={i} className="pl-3">• {plain(l.slice(2))}</p>
        : <p key={i}>{plain(l)}</p>)}
    </div>
  );
}

/** Primera apertura: sin aceptar no se entra a la app. */
export function TermsGate() {
  const { t } = useT();
  const accept = useStore((s) => s.acceptTerms);
  const [checked, setChecked] = useState(false);
  return (
    <main className="h-dvh flex flex-col gap-3 max-w-2xl mx-auto px-4 py-4" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 16px)' }}>
      <h1 className="font-heading text-2xl font-bold">{t('terms.title')}</h1>
      <Card className="!p-4 flex-1 min-h-0 overflow-y-auto"><TermsText /></Card>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
        {t('terms.agree')}
      </label>
      <Button full disabled={!checked} onClick={accept}>{t('terms.continue')}</Button>
    </main>
  );
}
