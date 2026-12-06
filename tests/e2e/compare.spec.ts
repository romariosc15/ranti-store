import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { gotoHydrated } from './helpers'

// Read-only: the comparison lives in the browser (localStorage), nothing is written
test.describe('product comparison', () => {
  test('compares two laptops side by side and highlights the differences', async ({ page }) => {
    await gotoHydrated(page, '/productos?categoria=laptops')
    await page.getByRole('button', { name: 'Comparar Andes Pro 14' }).click()
    await page.getByRole('button', { name: 'Comparar Andes Gamer 16' }).click()

    const bar = page.getByRole('region', { name: 'Comparación de productos' })
    await expect(bar).toContainText('Comparando laptops')
    await bar.getByRole('link', { name: 'Comparar (2)' }).click()

    await expect(page).toHaveURL(/\/comparar$/)
    const table = page.getByRole('table')
    await expect(table.getByRole('link', { name: 'Andes Pro 14' })).toBeVisible()
    await expect(table.getByRole('link', { name: 'Andes Gamer 16' })).toBeVisible()
    await expect(table.getByText('Mejor precio')).toBeVisible()
    await expect(table.getByRole('rowheader', { name: /RAM/ })).toContainText('(distinto)')

    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
    expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([])
  })

  test('does not mix categories and offers a new comparison instead', async ({ page }) => {
    await gotoHydrated(page, '/productos?categoria=laptops')
    await page.getByRole('button', { name: 'Comparar Andes Pro 14' }).click()

    await gotoHydrated(page, '/productos?categoria=celulares')
    await page.getByRole('button', { name: 'Comparar Kallpa X5' }).click()
    await expect(page.getByText('Solo puedes comparar productos de la misma categoría').first()).toBeVisible()

    await page.getByRole('button', { name: 'Nueva comparación' }).first().click()
    await expect(page.getByRole('region', { name: 'Comparación de productos' })).toContainText('Comparando celulares')
  })
})
