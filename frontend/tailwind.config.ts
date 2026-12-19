import type { Config } from 'tailwindcss'

// Renkler CSS değişkeni olarak src/styles/tokens.css içinde durur; burada adlara bağlanır (bölüm 4.2).
const v = (name: string) => `var(--${name})`

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: v('bg'),
        surface: v('surface'),
        'surface-2': v('surface-2'),
        text: v('text'),
        muted: v('muted'),
        line: v('line'),
        primary: v('primary'),
        'primary-strong': v('primary-strong'),
        'primary-dark': v('primary-dark'),
        success: v('success'),
        'success-strong': v('success-strong'),
        error: v('error'),
        'danger-strong': v('danger-strong'),
        gold: v('gold'),
        trunk: v('trunk'),
        pine: v('pine'),
        'code-bg': v('code-bg'),
        'code-text': v('code-text'),
        'hero-text': v('hero-text'),
        'hero-muted': v('hero-muted'),
        'node-idle': v('node-idle'),
      },
      fontFamily: {
        sans: ['"Nunito Variable"', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'Consolas', 'monospace'],
      },
      borderRadius: { btn: '16px' },
    },
  },
} satisfies Config
