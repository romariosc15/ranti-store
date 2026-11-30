import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { gotoHydrated } from './helpers'

// Requiere Supabase. Los envíos crean registros de prueba (correo e2e@ejemplo.pe).
const pages = ['/contacto', '/nosotros', '/preguntas-frecuentes', '/libro-de-reclamaciones']

for (const path of pages) {
  test(`sin violaciones de accesibilidad en ${path}`, async ({ page }) => {
    await gotoHydrated(page, path)
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
    expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([])
  })
}

test('las preguntas frecuentes se despliegan y tienen datos estructurados', async ({ page }) => {
  await gotoHydrated(page, '/preguntas-frecuentes')
  await page.getByRole('button', { name: '¿Hacen envíos a todo el Perú?' }).click()
  await expect(page.getByText('Enviamos a los 25 departamentos')).toBeVisible()
  const jsonLd = await page.locator('script[type="application/ld+json"]').allTextContents()
  expect(jsonLd.join(' ')).toMatch(/"@type":\s*"Question"/)
})

test('el formulario de contacto valida y envía el mensaje', async ({ page }) => {
  await gotoHydrated(page, '/contacto')
  await page.getByRole('button', { name: 'Enviar mensaje' }).click()
  await expect(page.getByText('Ingresa tu nombre')).toBeVisible()

  await page.getByLabel('Nombre completo').fill('Prueba Automática')
  await page.getByLabel('Correo').fill('e2e@ejemplo.pe')
  await page.getByRole('combobox', { name: 'Asunto' }).click()
  await page.getByRole('option', { name: 'Consulta de ventas' }).click()
  await page.getByLabel('Mensaje', { exact: true }).fill('Mensaje de prueba automatizada del formulario.')
  // Los errores se limpian mientras se escribe; esperar evita hacer clic durante el reacomodo
  await expect(page.getByText('Cuéntanos un poco más')).toBeHidden()
  await page.getByRole('checkbox', { name: /Acepto que Ranti Store/ }).check()
  await page.getByRole('button', { name: 'Enviar mensaje' }).click()

  await expect(page.getByText('¡Mensaje enviado!')).toBeVisible()
})

test('el Libro de Reclamaciones registra una hoja con número correlativo', async ({ page }) => {
  await gotoHydrated(page, '/libro-de-reclamaciones')
  await page.getByLabel('Nombre completo').fill('Prueba Automática')
  await page.getByLabel('Número de documento').fill('12345678')
  await page.getByLabel('Domicilio').fill('Av. Prueba 123, Lima')
  await page.getByLabel('Correo').fill('e2e@ejemplo.pe')
  await page.getByLabel('Descripción del producto o servicio').fill('Audífonos Wayra ANC')
  await page.getByLabel('Detalle', { exact: true }).fill('Hoja de reclamación creada por la prueba automatizada.')
  await page.getByLabel('Pedido del consumidor').fill('Ninguno, es una prueba.')
  await page.getByRole('checkbox', { name: /información proporcionada es verdadera/ }).check()
  await page.getByRole('button', { name: 'Registrar reclamación' }).click()

  await expect(page.getByRole('heading', { name: /Hoja de reclamación N\.° LR-\d{6}/ })).toBeVisible()
})
