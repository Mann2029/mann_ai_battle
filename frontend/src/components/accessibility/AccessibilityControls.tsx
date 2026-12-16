import { Accessibility, Check, Contrast, Moon, Sun, Type, WifiOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '../common/LanguageSwitcher';
import { useSettings } from '../../context/SettingsContext';

export function AccessibilityControls() {
  const { t } = useTranslation();
  const { theme, setTheme, fontScale, setFontScale, lowBandwidth, setLowBandwidth, reducedMotion, setReducedMotion } = useSettings();
  return <details className="access-menu">
    <summary aria-label={t('accessibility.settings')} title={t('accessibility.settings')}><Accessibility size={18} /><span className="access-menu__label">{t('accessibility.settings')}</span></summary>
    <div className="access-menu__panel">
      <div className="access-menu__heading"><strong>{t('accessibility.title')}</strong><span>{t('accessibility.settings')}</span></div>
      <fieldset className="access-menu__group"><legend>{t('accessibility.theme')}</legend>
        <div className="theme-choice">
          <button type="button" aria-pressed={theme === 'light'} onClick={() => setTheme('light')}><Sun size={16} />{t('accessibility.light')}</button>
          <button type="button" aria-pressed={theme === 'dark'} onClick={() => setTheme('dark')}><Moon size={16} />{t('accessibility.dark')}</button>
          <button type="button" aria-pressed={theme === 'contrast'} onClick={() => setTheme('contrast')}><Contrast size={16} />{t('accessibility.contrast')}</button>
        </div>
      </fieldset>
      <label className="access-menu__range"><span><Type size={16} />{t('accessibility.font')}</span>
        <input aria-label={t('accessibility.font')} type="range" min="0.92" max="1.24" step="0.08" value={fontScale} onChange={(event) => setFontScale(Number(event.target.value))} />
      </label>
      <label className="access-menu__toggle"><span><WifiOff size={16} />{t('accessibility.lowBandwidth')}</span><input type="checkbox" checked={lowBandwidth} onChange={(event) => setLowBandwidth(event.target.checked)} /><span className="toggle-ui" aria-hidden="true"><Check size={12} /></span></label>
      <label className="access-menu__toggle"><span><span className="motion-glyph" aria-hidden="true">↔</span>{t('accessibility.reducedMotion')}</span><input type="checkbox" checked={reducedMotion} onChange={(event) => setReducedMotion(event.target.checked)} /><span className="toggle-ui" aria-hidden="true"><Check size={12} /></span></label>
      <div className="access-menu__language"><LanguageSwitcher /></div>
    </div>
  </details>;
}
