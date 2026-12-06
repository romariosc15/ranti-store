import { expect, test } from '@playwright/test'

test('la portada tiene título, descripción e idioma', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/Ranti Store/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'es-PE')
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.+/)
  await expect(page.locator('h1')).toHaveCount(1)
})

test('robots.txt bloquea el panel', async ({ request }) => {
  // In development nuxt-robots blocks everything; this parameter simulates production
  const res = await request.get('/robots.txt?mockProductionEnv')
  expect(res.ok()).toBeTruthy()
  expect(await res.text()).toContain('Disallow: /admin')
})

test('el enlace "Saltar al contenido" es el primer elemento enfocable', async ({ page }) => {
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Saltar al contenido' })).toBeFocused()
})

test('cada página declara su URL canónica (sin parámetros de orden o búsqueda)', async ({ page }) => {
  await page.goto('/productos?categoria=audio&orden=precio-asc')
  const href = await page.locator('link[rel="canonical"]').getAttribute('href')
  expect(href).toMatch(/\/productos\?categoria=audio$/)
})
