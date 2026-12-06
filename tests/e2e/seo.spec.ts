import { expect, test } from '@playwright/test'

test('home page has a title, description and language', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/Ranti Store/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'es-PE')
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.+/)
  await expect(page.locator('h1')).toHaveCount(1)
})

test('robots.txt blocks the admin panel', async ({ request }) => {
  // In development nuxt-robots blocks everything; this parameter simulates production
  const res = await request.get('/robots.txt?mockProductionEnv')
  expect(res.ok()).toBeTruthy()
  expect(await res.text()).toContain('Disallow: /admin')
})

test('the "Saltar al contenido" skip link is the first focusable element', async ({ page }) => {
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Saltar al contenido' })).toBeFocused()
})

test('every page declares its canonical URL (without sort or search parameters)', async ({ page }) => {
  await page.goto('/productos?categoria=audio&orden=precio-asc')
  const href = await page.locator('link[rel="canonical"]').getAttribute('href')
  expect(href).toMatch(/\/productos\?categoria=audio$/)
})
