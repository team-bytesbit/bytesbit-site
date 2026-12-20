import type { Config } from 'tailwindcss'

export default <Partial<Config>>{
  content: ['./app/**/*.{vue,js,ts}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Space Grotesk"', '"Hind Siliguri"', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        bn: ['"Hind Siliguri"', '"Space Grotesk"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace']
      },
      colors: {
        background: '#000000',
        foreground: '#f5f5f4',
        primary: {
          DEFAULT: '#ff1e27',
          dark: '#b80f18'
        },
        wine: '#4b1d21',
        surface: '#0a0a0c',
        gray: {
          DEFAULT: '#16161a',
          light: '#26262b',
          text: '#8e8e93'
        },
        status: {
          live: '#22c55e'
        }
      }
    }
  },
  plugins: []
}
