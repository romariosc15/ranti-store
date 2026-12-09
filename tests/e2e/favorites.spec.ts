import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { gotoHydrated } from './helpers'

// Read-only: favorites live in the browser (localStorage), nothing is written
test.describe('favorite products', () => {
  test('saves products with the heart and lists them on /favoritos', async ({ page }) => {
    await gotoHydrated(page, '/productos?categoria=laptops')
    await page.getByRole('button', { name: 'Guardar Andes Pro 14 en favoritos' }).click()
    await page.getByRole('button', { name: 'Guardar Andes Gamer 16 en favoritos' }).click()
    await expect(page.getByRole('button', { name: 'Quitar Andes Pro 14 de favoritos' })).toHaveAttribute('aria-pressed', 'true')

    const headerLink = page.getByRole('banner').getByRole('link', { name: /^Favoritos/ })
    await expect(headerLink).toContainText('2')
    await headerLink.click()
    await expect(page).toHaveURL(/\/favoritos$/)
    await expect(page.getByText('2 productos guardados')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Andes Pro 14' })).toBeVisible()

    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
    expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([])

    // Removing one from the list updates it, and the choice survives a reload
    await page.getByRole('button', { name: 'Quitar Andes Gamer 16 de favoritos' }).click()
    await expect(page.getByText('1 producto guardado')).toBeVisible()
    await page.reload()
    await expect(page.getByText('1 producto guardado')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Andes Gamer 16' })).toHaveCount(0)
  })

  test('saves from the product page and shows an empty state when cleared', async ({ page }) => {
    await gotoHydrated(page, '/productos/kallpa-x5')
    await page.getByRole('button', { name: 'Guardar en favoritos', exact: true }).click()
    await expect(page.getByRole('button', { name: 'En favoritos', exact: true })).toBeVisible()

    await gotoHydrated(page, '/favoritos')
    await page.getByRole('button', { name: 'Vaciar favoritos' }).click()
    await expect(page.getByText('Aún no tienes favoritos')).toBeVisible()
  })
})
