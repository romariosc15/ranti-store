import type { Page } from '@playwright/test'

/** Navega y espera a que Vue haya activado la página (ver app.vue). */
export async function gotoHydrated(page: Page, url: string) {
  await page.goto(url)
  await page.locator('html[data-hydrated="true"]').waitFor()
}
