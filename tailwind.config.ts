import type { Config } from 'tailwindcss'

export default <Partial<Config>>{
  content: ['./app/**/*.{vue,js,ts}', './shared/data/generated/**/*.json'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '"Hind Siliguri"', 'system-ui', 'sans-serif'],
        bn: ['"Hind Siliguri"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace']
      },
      colors: {
        canvas: '#090d16',
        surface: '#0f1624',
        'surface-elevated': '#151e30',
        border: '#202c44',
        accent: {
          DEFAULT: '#22d3ee',
          soft: 'rgba(34, 211, 238, 0.12)',
          green: '#34d399',
          amber: '#fbbf24',
          rose: '#fb7185'
        }
      }
    }
  },
  plugins: []
}
