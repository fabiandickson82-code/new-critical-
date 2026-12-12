export type AccentThemeId = 'orange' | 'cream' | 'gold' | 'blue' | 'khaki' | 'brown';
export type ThemeMode = 'light' | 'dark';

export interface AccentThemeConfig {
  id: AccentThemeId;
  name: {
    en: string;
    sw: string;
    fr: string;
  };
  hex: string;
  onAccent: string;
  accentInkLight: string;
  accentInkDark: string;
  softLight: string;
  softDark: string;
  ringColor: string;
  needsBorderInLight?: boolean;
}

export const ACCENT_THEMES: AccentThemeConfig[] = [
  {
    id: 'orange',
    name: { en: 'Orange', sw: 'Machungwa', fr: 'Orange' },
    hex: '#F07824',
    onAccent: '#14100C',
    accentInkLight: '#B84D05',
    accentInkDark: '#FF964A',
    softLight: 'rgba(240, 120, 36, 0.12)',
    softDark: 'rgba(240, 120, 36, 0.18)',
    ringColor: 'rgba(240, 120, 36, 0.45)',
  },
  {
    id: 'cream',
    name: { en: 'Milk / Cream', sw: 'Maziwa / Krimu', fr: 'Lait / Crème' },
    hex: '#F4EBDD',
    onAccent: '#1A1714',
    accentInkLight: '#6B5335',
    accentInkDark: '#F4EBDD',
    softLight: 'rgba(180, 155, 118, 0.16)',
    softDark: 'rgba(244, 235, 221, 0.14)',
    ringColor: 'rgba(200, 180, 148, 0.55)',
    needsBorderInLight: true,
  },
  {
    id: 'gold',
    name: { en: 'Gold', sw: 'Dhahabu', fr: 'Or' },
    hex: '#C9A23A',
    onAccent: '#171308',
    accentInkLight: '#7D6012',
    accentInkDark: '#E2BD59',
    softLight: 'rgba(201, 162, 58, 0.14)',
    softDark: 'rgba(201, 162, 58, 0.18)',
    ringColor: 'rgba(201, 162, 58, 0.45)',
  },
  {
    id: 'blue',
    name: { en: 'Blue', sw: 'Bluu', fr: 'Bleu' },
    hex: '#2876B9',
    onAccent: '#FFFFFF',
    accentInkLight: '#1E6099',
    accentInkDark: '#6CB2EC',
    softLight: 'rgba(40, 118, 185, 0.12)',
    softDark: 'rgba(40, 118, 185, 0.20)',
    ringColor: 'rgba(40, 118, 185, 0.45)',
  },
  {
    id: 'khaki',
    name: { en: 'Khaki', sw: 'Khaki', fr: 'Kaki' },
    hex: '#B7A77B',
    onAccent: '#17150E',
    accentInkLight: '#5E5233',
    accentInkDark: '#D3C49A',
    softLight: 'rgba(183, 167, 123, 0.16)',
    softDark: 'rgba(183, 167, 123, 0.18)',
    ringColor: 'rgba(183, 167, 123, 0.45)',
  },
  {
    id: 'brown',
    name: { en: 'Brown', sw: 'Kahawia', fr: 'Marron' },
    hex: '#79513C',
    onAccent: '#FFFFFF',
    accentInkLight: '#694431',
    accentInkDark: '#D4A186',
    softLight: 'rgba(121, 81, 60, 0.12)',
    softDark: 'rgba(121, 81, 60, 0.24)',
    ringColor: 'rgba(121, 81, 60, 0.45)',
  },
];

export const THEME_MAP: Record<AccentThemeId, AccentThemeConfig> = ACCENT_THEMES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<AccentThemeId, AccentThemeConfig>,
);

export function applyThemeToDocument(accentTheme: AccentThemeId, mode: ThemeMode): void {
  const root = document.documentElement;
  const config = THEME_MAP[accentTheme] ?? ACCENT_THEMES[0];

  if (mode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  root.style.setProperty('--accent-bg', config.hex);
  root.style.setProperty('--accent-fg', config.onAccent);
  root.style.setProperty('--accent-ink', mode === 'dark' ? config.accentInkDark : config.accentInkLight);
  root.style.setProperty('--accent-soft', mode === 'dark' ? config.softDark : config.softLight);
  root.style.setProperty('--accent-ring', config.ringColor);
  root.style.setProperty(
    '--accent-border',
    mode === 'light' && config.needsBorderInLight ? 'rgba(22, 22, 24, 0.18)' : 'transparent',
  );
}
