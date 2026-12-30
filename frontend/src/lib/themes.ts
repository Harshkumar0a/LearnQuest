export type ThemePresetId =
  | 'default'
  | 'glassmorphism'
  | 'claymorphism'
  | 'neumorphism'
  | 'brutalism'
  | 'bento'
  | 'skeuomorphism'
  | 'liquid-glass'
  | 'spatial-ui';

export interface ThemePreset {
  id: ThemePresetId;
  name: string;
  tagline: string;
  swatches: [string, string, string, string];
  previewBg: string;
  previewCardBg: string;
  previewBorder: string;
  previewShadow: string;
  previewAccent: string;
  previewText: string;
  radiusLabel: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'glassmorphism',
    name: 'Glassmorphism',
    tagline: 'Frosted translucent panes over calm emerald-teal aurora.',
    swatches: ['#e8f5f3', '#005c55', '#fe932c', '#ffffff'],
    previewBg: 'linear-gradient(135deg, #dff3ef 0%, #eef4ff 55%, #f9efe4 100%)',
    previewCardBg: 'rgba(255, 255, 255, 0.62)',
    previewBorder: '1px solid rgba(255, 255, 255, 0.85)',
    previewShadow: '0 8px 32px rgba(0, 92, 85, 0.12)',
    previewAccent: '#006d64',
    previewText: '#132624',
    radiusLabel: '18px',
  },
  {
    id: 'claymorphism',
    name: 'Claymorphism',
    tagline: 'Soft, plump 3D clay surfaces with warm playful depth.',
    swatches: ['#f6f2eb', '#0f766e', '#ff8a3d', '#ffffff'],
    previewBg: '#f6f2eb',
    previewCardBg: '#fffdf9',
    previewBorder: '2px solid #f0e8dc',
    previewShadow: '8px 8px 18px rgba(168, 152, 130, 0.28), inset -3px -3px 8px rgba(0, 0, 0, 0.05)',
    previewAccent: '#0f766e',
    previewText: '#23201c',
    radiusLabel: '24px',
  },
  {
    id: 'neumorphism',
    name: 'Neumorphism',
    tagline: 'Extruded tactile slate-mist cards with dual soft shadows.',
    swatches: ['#e4ebf0', '#006a63', '#e07a1d', '#edf2f6'],
    previewBg: '#e4ebf0',
    previewCardBg: '#e4ebf0',
    previewBorder: '1px solid rgba(255,255,255,0.4)',
    previewShadow: '7px 7px 14px #c5cdd3, -7px -7px 14px #ffffff',
    previewAccent: '#006a63',
    previewText: '#1f2b33',
    radiusLabel: '18px',
  },
  {
    id: 'brutalism',
    name: 'Brutalism',
    tagline: 'High-contrast crisp ink borders and bold offset shadows.',
    swatches: ['#fffdf4', '#005c55', '#ff6b00', '#111111'],
    previewBg: '#fffdf4',
    previewCardBg: '#ffffff',
    previewBorder: '2.5px solid #111111',
    previewShadow: '5px 5px 0px #111111',
    previewAccent: '#ff6b00',
    previewText: '#111111',
    radiusLabel: '4px',
  },
  {
    id: 'bento',
    name: 'Bento Grid',
    tagline: 'Architectural hairline cards with balanced modern rhythm.',
    swatches: ['#f3f5f4', '#005c55', '#f59e0b', '#ffffff'],
    previewBg: '#f3f5f4',
    previewCardBg: '#ffffff',
    previewBorder: '1px solid #d5dedb',
    previewShadow: '0 1px 2px rgba(15, 23, 22, 0.06)',
    previewAccent: '#005c55',
    previewText: '#141a19',
    radiusLabel: '20px',
  },
  {
    id: 'skeuomorphism',
    name: 'Skeuomorphism',
    tagline: 'Paper-warm notebook surfaces with crafted physical depth.',
    swatches: ['#efe9dd', '#1f5e52', '#b85c1b', '#fbf8f1'],
    previewBg: 'linear-gradient(180deg, #f3ede2 0%, #e7dfd0 100%)',
    previewCardBg: 'linear-gradient(180deg, #fffdf9 0%, #f5efe3 100%)',
    previewBorder: '1px solid #cfc4b0',
    previewShadow: '0 4px 10px rgba(68, 52, 32, 0.14), inset 0 1px 0 #ffffff',
    previewAccent: '#1f5e52',
    previewText: '#2c251d',
    radiusLabel: '12px',
  },
  {
    id: 'liquid-glass',
    name: 'Liquid Glass',
    tagline: 'Refractive ocean-teal crystal sheen with luminous highlights.',
    swatches: ['#e6f4fb', '#0284c7', '#14b8a6', '#ffffff'],
    previewBg: 'linear-gradient(135deg, #dff1fb 0%, #e8f8f5 50%, #eef2ff 100%)',
    previewCardBg: 'rgba(255, 255, 255, 0.56)',
    previewBorder: '1px solid rgba(255, 255, 255, 0.92)',
    previewShadow: '0 10px 30px rgba(2, 132, 199, 0.14), inset 0 1px 0 rgba(255,255,255,0.9)',
    previewAccent: '#0284c7',
    previewText: '#0f2533',
    radiusLabel: '22px',
  },
  {
    id: 'spatial-ui',
    name: 'Spatial UI',
    tagline: 'Deep midnight glass layers floating in focused dark space.',
    swatches: ['#0c1218', '#5eead4', '#fbbf24', '#16202a'],
    previewBg: 'radial-gradient(circle at top left, #172736 0%, #0b1016 70%)',
    previewCardBg: 'rgba(22, 32, 42, 0.78)',
    previewBorder: '1px solid rgba(148, 197, 214, 0.22)',
    previewShadow: '0 16px 40px rgba(0, 0, 0, 0.45)',
    previewAccent: '#5eead4',
    previewText: '#e6f1f5',
    radiusLabel: '20px',
  },
];

export const DEFAULT_THEME_PRESET: ThemePresetId = 'default';
