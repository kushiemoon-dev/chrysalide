import { test, expect } from '@playwright/test'
import { skipOnboarding } from './helpers'

test.describe('Redirections des anciennes routes', () => {
  test.beforeEach(async ({ page }) => {
    await skipOnboarding(page)
  })

  for (const [from, to] of [
    ['/medications/calendar', '/medications'],
    ['/medications/history', '/medications'],
    ['/appointments/calendar', '/appointments'],
    ['/journal/new', '/journal'],
    ['/progress/compare', '/progress'],
    ['/journal/5/edit', '/journal/5'],
    ['/resources/faq', '/resources'],
    ['/acts', '/objectives'],
  ]) {
    test(`${from} mène à ${to}`, async ({ page }) => {
      await page.goto(from)
      await expect(page).toHaveURL(to)
    })
  }
})
