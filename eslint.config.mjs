// @ts-check
import pluginVueA11y from 'eslint-plugin-vuejs-accessibility'
import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt(
  ...pluginVueA11y.configs['flat/recommended'],
  {
    rules: {
      // Nuxt UI components and icons already handle their own labels
      'vuejs-accessibility/label-has-for': 'off',
    },
  },
  {
    ignores: ['supabase/.temp/**', 'playwright-report/**', 'test-results/**'],
  },
)
