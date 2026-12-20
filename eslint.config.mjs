// @ts-check
import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt(
  {
    ignores: [
      '.agents/**',
      '.private-vault/**',
      'shared/data/generated/**',
      '.content-sync/**',
      '.output/**',
      '.nuxt/**',
      'dist/**',
      'infra/**'
    ]
  },
  {
    rules: {
      'vue/multi-word-component-names': 'off',
      'vue/no-v-html': 'off',
      'vue/html-self-closing': 'off'
    }
  }
)
