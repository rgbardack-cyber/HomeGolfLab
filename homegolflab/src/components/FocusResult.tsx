import { Card, Stat } from '@/components/ui';
import { MIN_REPEAT, REF, tiltSpread } from '@/lib/focus';
import type { SwingResult } from '@/lib/swing';
import { useStore } from '@/store';
import { useT } from '@/i18n';

/** Resultado del swing con el enfoque en dos medidas: sin nota, sin colores de "bien/mal". */
export function FocusResult({ r }: { r: SwingResult }) {
  const { t } = useT();
  const sessions = useStore((s) => s.sessions);
  const spread = r.view === 'atras' ? tiltSpread(sessions) : null;
  return (
    <Card className="!p-4 space-y-3" >
      {r.view === 'atras' ? (
        <>
          <h3 className="font-semibold text-sm">{t('focus.tiltTitle')}</h3>
          <div className="grid grid-cols-2 gap-2">
            <Stat label={t('focus.tiltAddress')} value={r.metrics.spineAddressDeg} unit="°" />
            {spread && <Stat label={t('focus.tiltSpread', { n: spread.n })} value={`±${spread.sd}`} unit="°" />}
          </div>
          {!spread && <p className="text-sm text-muted-foreground">{t('focus.tiltMore', { n: MIN_REPEAT })}</p>}
          <p className="text-sm text-muted-foreground">{t('focus.tiltRef', { deg: REF.addressDeg })}</p>
          <p className="text-sm text-muted-foreground">{t('focus.tiltOther')}</p>
        </>
      ) : (
        <>
          <h3 className="font-semibold text-sm">{t('focus.tempoTitle')}</h3>
          <div className="grid grid-cols-3 gap-2">
            <Stat label={t('focus.back')} value={r.metrics.backswingSec} unit="s" />
            <Stat label={t('focus.down')} value={r.metrics.downswingSec} unit="s" />
            <Stat label={t('focus.ratio')} value={`${r.metrics.tempoRatio}:1`} />
          </div>
          <p className="text-sm text-muted-foreground">{t('focus.tempoRef', { back: REF.backswingSec, down: REF.downswingSec })}</p>
          <p className="text-sm text-muted-foreground">{t('focus.tempoOther')}</p>
        </>
      )}
      <p className="text-xs text-muted-foreground border-t border-border pt-2">{t('focus.disclaimer')}</p>
    </Card>
  );
}
