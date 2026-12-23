import type { Config } from 'tailwindcss'
import { bytesbitTailwindTheme } from '@bytesbit/design-tokens/tailwind'

export default <Partial<Config>>{
  content: ['./app/**/*.{vue,js,ts}'],
  theme: {
    extend: bytesbitTailwindTheme
  },
  plugins: []
}
