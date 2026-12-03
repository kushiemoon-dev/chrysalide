import { test, expect, type Page } from '@playwright/test'
import { skipOnboarding, seedRecord, setPreferenceRaw } from './helpers'

const medication = {
  name: 'Estradiol',
  type: 'estrogen',
  dosage: 2,
  unit: 'mg',
  frequency: '1x/jour',
  method: 'pill',
  startDate: new Date('2024-01-01'),
  isActive: true,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
}

// The click can land before hydration: retry until the sheet opens
async function openAllPages(page: Page) {
  await expect(async () => {
    await page.getByTestId('bottom-bar').getByRole('button', { name: 'Tout' }).click()
    await expect(page.getByTestId('all-pages')).toBeVisible({ timeout: 500 })
  }).toPass()
}

test.describe('Menu latéral', () => {
  for (const width of [1280, 900, 861]) {
    test(`à ${width} px : menu visible avec ses groupes, barre du bas cachée`, async ({ page }) => {
      await skipOnboarding(page)
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/')
      const side = page.getByTestId('side-nav')
      await expect(side).toBeVisible()
      for (const title of ['Quotidien', 'Santé', 'Parcours', 'Réglages']) {
        await expect(side.getByText(title, { exact: true })).toBeVisible()
      }
      await expect(page.getByTestId('bottom-bar')).toBeHidden()
      await expect(page.getByRole('link', { name: 'Chirurgie' })).toHaveCount(0)
    })
  }

  test('le lien de la page courante porte aria-current', async ({ page }) => {
    await skipOnboarding(page)
    await page.goto('/medications/1')
    const link = page.getByTestId('side-nav').getByRole('link', { name: 'Traitements' })
    await expect(link).toHaveAttribute('aria-current', 'page')
  })
})

test.describe('Barre du bas', () => {
  for (const width of [860, 420]) {
    test(`à ${width} px : barre à quatre entrées, menu caché`, async ({ page }) => {
      await skipOnboarding(page)
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/')
      const bar = page.getByTestId('bottom-bar')
      await expect(bar).toBeVisible()
      await expect(bar.locator('a, button')).toHaveCount(4)
      for (const name of ["Aujourd'hui", 'Traitements', 'Rendez-vous', 'Tout']) {
        await expect(bar.getByText(name, { exact: true })).toBeVisible()
      }
      await expect(page.getByTestId('side-nav')).toBeHidden()
    })
  }

  test('« Tout » ouvre la liste groupée, Échap la ferme et rend le focus au bouton', async ({
    page,
  }) => {
    await skipOnboarding(page)
    await page.setViewportSize({ width: 420, height: 800 })
    await page.goto('/')
    const button = page.getByTestId('bottom-bar').getByRole('button', { name: 'Tout' })
    const sheet = page.getByTestId('all-pages')
    await openAllPages(page)
    await expect(sheet).toBeVisible()
    for (const title of ['Quotidien', 'Santé', 'Parcours']) {
      await expect(sheet.getByText(title, { exact: true })).toBeVisible()
    }
    await page.keyboard.press('Escape')
    await expect(sheet).toBeHidden()
    await expect(button).toBeFocused()
  })
})

test.describe('Pages masquées', () => {
  test('une page masquée disparaît du menu et de « Tout »', async ({ page }) => {
    await skipOnboarding(page)
    await page.goto('/')
    await setPreferenceRaw(page, 'hiddenPages', ['progress'])
    await page.reload()
    await expect(
      page.getByTestId('side-nav').getByRole('link', { name: 'Progression' })
    ).toHaveCount(0)

    await page.setViewportSize({ width: 420, height: 800 })
    await openAllPages(page)
    await expect(
      page.getByTestId('all-pages').getByRole('link', { name: 'Objectifs' })
    ).toBeVisible()
    await expect(
      page.getByTestId('all-pages').getByRole('link', { name: 'Progression' })
    ).toHaveCount(0)
  })
})

test.describe('Première ouverture', () => {
  test('les premiers pas : ni menu ni barre du bas', async ({ page }) => {
    await page.goto('/onboarding')
    await expect(page.getByTestId('side-nav')).toHaveCount(0)
    await expect(page.getByTestId('bottom-bar')).toHaveCount(0)
  })

  test('base vide : « / » mène aux premiers pas', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveURL(/\/onboarding/)
  })

  test('base avec un médicament : « / » reste sur Aujourd’hui', async ({ page }) => {
    await page.goto('/onboarding')
    await seedRecord(page, 'medications', medication)
    await page.goto('/')
    await expect(page).toHaveURL(/localhost:5173\/$/)
    await expect(page.getByTestId('side-nav')).toBeVisible()
  })
})
