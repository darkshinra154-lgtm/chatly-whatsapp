import { Check, CheckCheck, Clock, AlertCircle } from 'lucide-react';
import { t } from '../../i18n';

/** 🕓 pending · ✓ sent · ✓✓ delivered · blue ✓✓ read */
export function Ticks({ status, className = '' }) {
  if (status === 'pending') return <Clock size={14} className={`shrink-0 ${className}`} aria-label={t('ticks.sending')} />;
  if (status === 'failed') return <AlertCircle size={15} className={`shrink-0 text-danger ${className}`} aria-label={t('ticks.failed')} />;
  if (status === 'sent') return <Check size={16} className={`shrink-0 ${className}`} aria-label={t('ticks.sent')} />;
  return <CheckCheck size={16} className={`shrink-0 ${status === 'read' ? 'text-tick' : ''} ${className}`} aria-label={status === 'read' ? t('ticks.read') : t('ticks.delivered')} />;
}
