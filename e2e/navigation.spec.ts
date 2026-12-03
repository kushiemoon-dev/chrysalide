import { test, expect } from '@playwright/test'
import { skipOnboarding } from './helpers'

test.describe('Navigation principale', () => {
  test.beforeEach(async ({ page }) => {
    await skipOnboarding(page)
  })

  test("la page d'accueil se charge", async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle(/Chrysalide/)
  })

  test('navigation vers Traitements via le menu', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('side-nav').getByRole('link', { name: 'Traitements' }).click()
    await expect(page).toHaveURL(/\/medications/)
  })

  test('navigation vers Prises de sang via le menu', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('side-nav').getByRole('link', { name: 'Prises de sang' }).click()
    await expect(page).toHaveURL(/\/bloodtests/)
  })

  test('la page médicaments contient un lien pour ajouter', async ({ page }) => {
    await page.goto('/medications')
    const addLink = page.getByRole('link', { name: /ajouter|nouveau|new|\+/i })
    await expect(addLink.first()).toBeVisible()
  })

  test('la page analyses contient un lien pour ajouter', async ({ page }) => {
    await page.goto('/bloodtests')
    const addLink = page.getByRole('link', { name: /ajouter|nouveau|new|\+/i })
    await expect(addLink.first()).toBeVisible()
  })
})
