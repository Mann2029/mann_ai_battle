import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

type ThemeMode = 'light' | 'dark' | 'contrast';
interface SettingsValue {
  theme: ThemeMode;
  fontScale: number;
  lowBandwidth: boolean;
  reducedMotion: boolean;
  setTheme: (theme: ThemeMode) => void;
  setFontScale: (scale: number) => void;
  setLowBandwidth: (enabled: boolean) => void;
  setReducedMotion: (enabled: boolean) => void;
}
const STORAGE_KEY = 'campusone.display.v1';
const defaults = { theme: 'light' as ThemeMode, fontScale: 1, lowBandwidth: false, reducedMotion: false };
const SettingsContext = createContext<SettingsValue | null>(null);

function readSettings() {
  if (typeof window === 'undefined') return defaults;
  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}') as Partial<typeof defaults>;
    const theme: ThemeMode = value.theme === 'dark' || value.theme === 'contrast' ? value.theme : 'light';
    return {
      theme,
      fontScale: [0.92, 1, 1.12, 1.24].includes(value.fontScale ?? 1) ? value.fontScale! : 1,
      lowBandwidth: value.lowBandwidth === true,
      reducedMotion: value.reducedMotion === true,
    };
  } catch {
    return defaults;
  }
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const initial = readSettings();
  const [theme, setTheme] = useState<ThemeMode>(initial.theme);
  const [fontScale, setFontScale] = useState(initial.fontScale);
  const [lowBandwidth, setLowBandwidth] = useState(initial.lowBandwidth);
  const [reducedMotion, setReducedMotion] = useState(initial.reducedMotion);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.lowBandwidth = String(lowBandwidth);
    root.dataset.reducedMotion = String(reducedMotion);
    root.style.setProperty('--type-scale', String(fontScale));
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ theme, fontScale, lowBandwidth, reducedMotion }));
  }, [theme, fontScale, lowBandwidth, reducedMotion]);

  const value = useMemo(() => ({ theme, fontScale, lowBandwidth, reducedMotion, setTheme, setFontScale, setLowBandwidth, setReducedMotion }), [theme, fontScale, lowBandwidth, reducedMotion]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsValue {
  const value = useContext(SettingsContext);
  if (!value) throw new Error('useSettings must be used inside SettingsProvider');
  return value;
}
