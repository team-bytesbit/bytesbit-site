import { colors, fonts } from './index'

export const bytesbitTailwindTheme = {
  fontFamily: {
    sans: [...fonts.sans],
    display: [...fonts.display],
    bn: [...fonts.bn],
    mono: [...fonts.mono]
  },
  colors: {
    background: colors.background,
    foreground: colors.foreground,
    primary: {
      DEFAULT: colors.primary,
      dark: colors.primaryDark
    },
    wine: colors.wine,
    surface: colors.surface,
    gray: {
      DEFAULT: colors.gray,
      light: colors.grayLight,
      text: colors.grayText
    },
    status: {
      live: colors.statusLive
    }
  }
}
