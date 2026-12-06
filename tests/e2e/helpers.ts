import type { Page } from '@playwright/test'

/** Navigates and waits until Vue has hydrated the page (see app.vue). */
export async function gotoHydrated(page: Page, url: string) {
  await page.goto(url)
  await page.locator('html[data-hydrated="true"]').waitFor()
}
