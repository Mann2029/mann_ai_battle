import { Globe2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const labels: Record<string, string> = { en: 'English', hi: 'हिन्दी', gu: 'ગુજરાતી' };
export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { i18n, t } = useTranslation();
  return <label className={`language-switcher${compact ? ' language-switcher--compact' : ''}`}>
    <Globe2 size={17} aria-hidden="true" />
    <span className={compact ? 'sr-only' : ''}>{t('accessibility.language')}</span>
    <select aria-label={t('accessibility.language')} value={i18n.resolvedLanguage || 'en'} onChange={(event) => void i18n.changeLanguage(event.target.value)}>
      {Object.entries(labels).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
    </select>
  </label>;
}
