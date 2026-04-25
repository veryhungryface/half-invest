import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          base: '#0b0e11',
          panel: '#11151b',
          elev: '#161b22',
          hover: '#1a212b',
        },
        line: {
          DEFAULT: '#1f2630',
          strong: '#2a3340',
        },
        ink: {
          primary: '#e6edf3',
          secondary: '#8b949e',
          muted: '#6b7280',
        },
        sig: {
          up: '#22c55e',
          down: '#ef4444',
          warn: '#f59e0b',
          half: '#dc2626',
          accent: '#3b82f6',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        kr: ['Pretendard', 'Inter', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],
      },
    },
  },
  plugins: [],
};

export default config;
