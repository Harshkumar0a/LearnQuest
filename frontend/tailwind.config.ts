import type { Config } from 'tailwindcss';

/**
 * LearnQuest Tailwind configuration.
 * Design tokens mirror stitch_learnquest_gamified_lms_platform/learnquest_design_system.md
 */
const config: Config = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        success: '#15803D',
        'on-success': '#FFFFFF',
        warning: '#B45309',
        'on-warning': '#FFFFFF',

        // Semantic CSS-variable-backed tokens (switch seamlessly between light & dark)
        primary: 'var(--lq-primary)',
        'on-primary': 'var(--lq-on-primary)',
        'primary-container': 'var(--lq-primary-container)',
        'on-primary-container': 'var(--lq-on-primary-container)',
        secondary: 'var(--lq-secondary)',
        'on-secondary': 'var(--lq-on-secondary)',
        'secondary-container': 'var(--lq-secondary-container)',
        'on-secondary-container': 'var(--lq-on-secondary-container)',
        tertiary: 'var(--lq-tertiary)',
        'on-tertiary': 'var(--lq-on-tertiary)',
        'tertiary-container': 'var(--lq-tertiary-container)',
        'on-tertiary-container': 'var(--lq-on-tertiary-container)',
        error: 'var(--lq-error)',
        'on-error': 'var(--lq-on-error)',
        'error-container': 'var(--lq-error-container)',
        'on-error-container': 'var(--lq-on-error-container)',
        background: 'var(--lq-background)',
        'on-background': 'var(--lq-on-background)',
        surface: 'var(--lq-surface)',
        'surface-dim': 'var(--lq-surface-dim)',
        'surface-bright': 'var(--lq-surface-bright)',
        'surface-container-lowest': 'var(--lq-surface-container-lowest)',
        'surface-container-low': 'var(--lq-surface-container-low)',
        'surface-container': 'var(--lq-surface-container)',
        'surface-container-high': 'var(--lq-surface-container-high)',
        'surface-container-highest': 'var(--lq-surface-container-highest)',
        'on-surface': 'var(--lq-on-surface)',
        'surface-variant': 'var(--lq-surface-variant)',
        'on-surface-variant': 'var(--lq-on-surface-variant)',
        outline: 'var(--lq-outline)',
        'outline-variant': 'var(--lq-outline-variant)',
        'inverse-surface': 'var(--lq-inverse-surface)',
        'inverse-on-surface': 'var(--lq-inverse-on-surface)',
        'inverse-primary': 'var(--lq-inverse-primary)',
      },
      borderRadius: {
        sm: '6px',
        DEFAULT: '12px',
        md: '14px',
        lg: '16px',
        xl: '20px',
        full: '9999px',
      },
      spacing: {
        'gutter-xs': '4px',
        'gutter-sm': '8px',
        'gutter-md': '16px',
        'gutter-lg': '24px',
        'gutter-xl': '32px',
        section: '40px',
        'page-margin': '24px',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        headline: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        title: ['"Instrument Sans"', 'system-ui', 'sans-serif'],
        body: ['"Instrument Sans"', 'system-ui', 'sans-serif'],
        label: ['"Instrument Sans"', 'system-ui', 'sans-serif'],
        mono: ['"Space Mono"', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        'display-lg': ['40px', { lineHeight: '46px', letterSpacing: '-0.5px', fontWeight: '700' }],
        'display-lg-mobile': ['30px', { lineHeight: '36px', letterSpacing: '-0.25px', fontWeight: '700' }],
        'headline-lg': ['32px', { lineHeight: '38px', letterSpacing: '-0.25px', fontWeight: '700' }],
        'headline-md': ['24px', { lineHeight: '30px', letterSpacing: '-0.15px', fontWeight: '600' }],
        'title-lg': ['20px', { lineHeight: '26px', letterSpacing: '0px', fontWeight: '600' }],
        'title-md': ['16px', { lineHeight: '22px', letterSpacing: '0px', fontWeight: '600' }],
        'body-lg': ['16px', { lineHeight: '24px', letterSpacing: '0px', fontWeight: '400' }],
        'body-md': ['14px', { lineHeight: '21px', letterSpacing: '0px', fontWeight: '400' }],
        'label-lg': ['14px', { lineHeight: '20px', letterSpacing: '0.1px', fontWeight: '600' }],
        'label-md': ['12px', { lineHeight: '16px', letterSpacing: '0.2px', fontWeight: '600' }],
        'label-sm': ['12px', { lineHeight: '14px', letterSpacing: '0.3px', fontWeight: '600' }],
        'mono-md': ['14px', { lineHeight: '20px', letterSpacing: '0px', fontWeight: '700' }],
      },
      transitionDuration: {
        'state-change': '120ms',
        'surface-enter': '240ms',
        'card-flip': '380ms',
      },
      transitionTimingFunction: {
        'state-change': 'ease-out',
        'surface-enter': 'cubic-bezier(0.2, 0, 0, 1)',
        'card-flip': 'cubic-bezier(0.4, 0, 0.2, 1)',
      },
    },
  },
  plugins: [],
};

export default config;
