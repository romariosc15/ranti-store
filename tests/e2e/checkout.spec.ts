import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// Requiere Supabase con los datos de supabase/seed.sql
test.describe('flujo de compra', () => {
  test('agregar al carrito, completar checkout y ver la confirmación', async ({ page }) => {
    await page.goto('/productos/wayra-anc')
    await page.getByRole('button', { name: 'Agregar al carrito' }).click()
    await expect(page.getByText('Agregado al carrito')).toBeVisible()

    await page.goto('/carrito')
    await expect(page.getByRole('link', { name: 'Wayra ANC' })).toBeVisible()
    await page.getByRole('link', { name: 'Continuar con la compra' }).click()

    await expect(page).toHaveURL(/\/checkout/)
    const a11y = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze()
    expect(a11y.violations, JSON.stringify(a11y.violations, null, 2)).toEqual([])

    await page.getByLabel('Correo').fill('e2e@ejemplo.pe')
    await page.getByLabel('Celular').fill('987654321')
    await page.getByLabel('Nombre completo').fill('Prueba Automática')
    await page.getByLabel('DNI').fill('12345678')
    await page.getByRole('button', { name: 'Departamento' }).click()
    await page.getByRole('option', { name: 'Arequipa' }).click()
    await page.getByLabel('Provincia').fill('Arequipa')
    await page.getByLabel('Distrito').fill('Yanahuara')
    await page.getByLabel('Dirección').fill('Calle Misti 456')

    // Arequipa paga tarifa de provincias (el producto cuesta menos de S/ 500)
    await expect(page.getByText(/S\/\s?25\.00/)).toBeVisible()

    await page.getByRole('button', { name: 'Confirmar pedido' }).click()
    await expect(page).toHaveURL(/\/pedido\/confirmado/)
    await expect(page.getByRole('heading', { name: '¡Gracias por tu compra!' })).toBeVisible()
  })

  test('muestra errores de validación sin enviar el pedido', async ({ page }) => {
    await page.goto('/productos/inti-keys')
    await page.getByRole('button', { name: 'Agregar al carrito' }).click()
    await page.goto('/checkout')

    await page.getByRole('button', { name: 'Confirmar pedido' }).click()
    await expect(page.getByText('Ingresa un correo válido')).toBeVisible()
    await expect(page).toHaveURL(/\/checkout/)
  })
})
