import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { gotoHydrated } from './helpers'
import { E2E_EMAIL } from './test-data'

// Requires Supabase with the data from supabase/seed.sql
test.describe('purchase flow', () => {
  test('adds to cart, completes checkout and shows the confirmation', { tag: '@writes' }, async ({ page }) => {
    await gotoHydrated(page, '/productos/wayra-anc')
    await page.getByRole('button', { name: 'Agregar al carrito', exact: true }).click()
    await expect(page.getByText('Agregado al carrito').first()).toBeVisible()

    await gotoHydrated(page, '/carrito')
    await expect(page.getByRole('link', { name: 'Wayra ANC' })).toBeVisible()
    await page.getByRole('link', { name: 'Continuar con la compra' }).click()

    await expect(page).toHaveURL(/\/checkout/)
    const a11y = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze()
    expect(a11y.violations, JSON.stringify(a11y.violations, null, 2)).toEqual([])

    await page.getByLabel('Correo').fill(E2E_EMAIL)
    await page.getByLabel('Celular').fill('987654321')
    await page.getByLabel('Nombre completo').fill('Prueba Automática')
    await page.getByRole('textbox', { name: /^DNI/ }).fill('12345678')
    await page.getByRole('combobox', { name: 'Departamento' }).click()
    await page.getByRole('option', { name: 'Arequipa' }).click()
    await page.getByLabel('Provincia').fill('Arequipa')
    await page.getByLabel('Distrito').fill('Yanahuara')
    await page.getByLabel('Dirección').fill('Calle Misti 456')

    // Arequipa pays the provinces rate (the product costs less than S/ 500)
    await expect(page.getByText(/S\/\s?25\.00/)).toBeVisible()

    await page.getByRole('button', { name: 'Confirmar pedido' }).click()
    await expect(page).toHaveURL(/\/pedido\/confirmado/)
    await expect(page.getByRole('heading', { name: '¡Gracias por tu compra!' })).toBeVisible()
  })

  test('shows validation errors without submitting the order', async ({ page }) => {
    await gotoHydrated(page, '/productos/inti-keys')
    await page.getByRole('button', { name: 'Agregar al carrito', exact: true }).click()
    await expect(page.getByText('Agregado al carrito').first()).toBeVisible()
    await gotoHydrated(page, '/checkout')

    await page.getByRole('button', { name: 'Confirmar pedido' }).click()
    await expect(page.getByText('Ingresa un correo válido')).toBeVisible()
    await expect(page).toHaveURL(/\/checkout/)
  })
})
