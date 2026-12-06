import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { gotoHydrated } from './helpers'

// Fails if any public page has WCAG 2.2 A/AA accessibility issues
const pages = ['/', '/productos', '/productos/kallpa-neo', '/login']

for (const path of pages) {
  test(`has no accessibility violations on ${path}`, async ({ page }) => {
    await gotoHydrated(page, path)
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()

    expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([])
  })
}
