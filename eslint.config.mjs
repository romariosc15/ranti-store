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
    // `z` must come from shared/schemas/zod.ts, which turns off Zod's eval
    // probe before any schema exists (the CSP blocks eval)
    ignores: ['shared/schemas/zod.ts'],
    rules: {
      '@typescript-eslint/no-restricted-imports': ['error', {
        paths: [{ name: 'zod', message: 'Import { z } from shared/schemas/zod instead.', allowTypeImports: true }],
      }],
    },
  },
  {
    ignores: ['supabase/.temp/**', 'playwright-report/**', 'test-results/**'],
  },
)
