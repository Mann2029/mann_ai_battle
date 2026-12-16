import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Noto Sans Devanagari', 'Noto Sans Gujarati', 'system-ui', 'sans-serif'],
        display: ['Inter', 'Noto Sans Devanagari', 'Noto Sans Gujarati', 'system-ui', 'sans-serif'],
      },
      colors: {
        campus: {
          white: '#FFFFFF',
          cloud: '#F8FAFC',
          neutral: '#F1F5F9',
          ice: '#EFF6FF',
          lavender: '#F5F3FF',
          mint: '#ECFDF5',
          amber: '#FFFBEB',
          rose: '#FEF2F2',
          cyan: '#ECFEFF',
          royal: '#2563EB',
          violet: '#7C3AED',
          indigo: '#4F46E5',
          sky: '#0EA5E9',
          deep: '#1D4ED8',
          ink: '#0F172A',
          slate: '#475569',
          muted: '#64748B',
          border: '#E2E8F0',
        },
      },
      borderRadius: {
        control: '8px',
        btn: '10px',
        card: '16px',
        feature: '22px',
        hero: '28px',
      },
      boxShadow: {
        subtle: '0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 12px rgba(15, 23, 42, 0.04)',
        card: '0 4px 20px rgba(15, 23, 42, 0.05), 0 1px 3px rgba(15, 23, 42, 0.03)',
        float: '0 16px 40px rgba(37, 99, 235, 0.10), 0 4px 12px rgba(15, 23, 42, 0.05)',
      },
    },
  },
  plugins: [],
} satisfies Config;
