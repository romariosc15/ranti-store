// @ts-check
import pluginVueA11y from 'eslint-plugin-vuejs-accessibility'
import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt(
  ...pluginVueA11y.configs['flat/recommended'],
  {
    rules: {
      // Los componentes de Nuxt UI e iconos ya gestionan sus etiquetas
      'vuejs-accessibility/label-has-for': 'off',
    },
  },
  {
    ignores: ['supabase/.temp/**', 'playwright-report/**', 'test-results/**'],
  },
)
