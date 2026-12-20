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
        foreground: '#ffffff',
        primary: {
          DEFAULT: '#ff0000',
          dark: '#cc0000'
        },
        surface: '#0a0a0a',
        gray: {
          DEFAULT: '#1a1a1a',
          light: '#2a2a2a',
          text: '#888888'
        }
      }
    }
  },
  plugins: []
}
