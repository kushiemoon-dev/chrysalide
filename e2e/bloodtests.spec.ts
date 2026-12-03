import { test, expect, type Page } from '@playwright/test'
import { skipOnboarding, seedRecord } from './helpers'

const day = (n: number) => {
  const d = new Date()
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() - n)
  return d
}
const created = new Date('2024-01-01')

async function seedTests(page: Page, list: Record<string, unknown>[]) {
  await page.goto('/onboarding')
  let id = 1
  for (const t of list) await seedRecord(page, 'bloodTests', { id: id++, createdAt: created, ...t })
}

const withPath = (page: Page, targetGender = 'feminizing') =>
  seedRecord(page, 'userProfile', { id: 1, targetGender, createdAt: created, updatedAt: created })

const estradiolSeries = [
  { date: day(60), results: [{ marker: 'estradiol', value: 80, unit: 'pg/mL' }] },
  {
    date: day(10),
    results: [
      { marker: 'estradiol', value: 142, unit: 'pg/mL' },
      { marker: 'testosterone', value: 0.3, unit: 'ng/mL' },
      { marker: 'prolactin', value: 40, unit: 'µg/L' },
      { marker: 'shbg', value: 50, unit: 'nmol/L' },
    ],
  },
]

test.describe('Prises de sang : lecture et fiche', () => {
  test.beforeEach(async ({ page }) => {
    await skipOnboarding(page)
  })

  test('base vide : invitation à ajouter un bilan', async ({ page }) => {
    await page.goto('/bloodtests')
    await expect(page.getByText('Pas encore de bilan.')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Ajouter un bilan' })).toBeVisible()
  })

  test('phrase de lecture du dernier bilan, avec ce qui est à regarder', async ({ page }) => {
    await seedTests(page, estradiolSeries)
    await withPath(page)
    await page.goto('/bloodtests')
    await expect(page.getByText('Dans ta cible : 2 sur 3.')).toBeVisible()
    await expect(page.getByText('À regarder : prolactine (au-dessus).')).toBeVisible()
  })

  test('profil sans parcours : valeurs affichées, aucune bande ni lecture', async ({ page }) => {
    await seedTests(page, estradiolSeries)
    await page.goto('/bloodtests?marker=estradiol')
    await expect(page.getByText('Dans ta cible', { exact: false })).toHaveCount(0)
    await expect(page.getByText(/Au-dessus de ta cible|Sous ta cible/)).toHaveCount(0)
    await expect(page.getByText('Dis quel est ton parcours dans Réglages')).toBeVisible()
    await expect(page.getByText('142 pg/mL').first()).toBeVisible()
    await expect(page.getByText(/Pas de cible tant que ton parcours/)).toBeVisible()
  })

  test('une valeur ouvre sa courbe, la cible et d’où elle vient', async ({ page }) => {
    await seedTests(page, estradiolSeries)
    await withPath(page)
    await page.goto('/bloodtests')
    await page.getByRole('link', { name: /Œstradiol/ }).click()
    await expect(page).toHaveURL(/marker=estradiol/)
    await expect(page.getByText('Ta cible : 100 à 200 pg/mL.')).toBeVisible()
    await expect(page.getByRole('slider', { name: /Œstradiol/ })).toBeVisible()
    await page.getByText("D'où vient cette cible ?").click()
    await expect(page.getByText(/sans source citée/)).toBeVisible()
  })

  test('la source citée n’existe que pour la testostérone masculinisante', async ({ page }) => {
    await seedTests(page, [
      { date: day(30), results: [{ marker: 'testosterone', value: 3, unit: 'ng/mL' }] },
      { date: day(5), results: [{ marker: 'testosterone', value: 5, unit: 'ng/mL' }] },
    ])
    await withPath(page, 'masculinizing')
    await page.goto('/bloodtests?marker=testosterone')
    await page.getByText("D'où vient cette cible ?").click()
    await expect(page.getByText('Source : Callen-Lorde.')).toBeVisible()
  })

  test('un tap sur la courbe affiche la bulle et elle reste ouverte jusqu’à un tap ailleurs', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      hasTouch: true,
      locale: 'fr',
      viewport: { width: 400, height: 900 },
    })
    const page = await context.newPage()
    await skipOnboarding(page)
    await seedTests(page, estradiolSeries)
    await page.goto('/bloodtests?marker=estradiol')
    const chart = page.getByRole('slider', { name: /Œstradiol/ })
    await expect(chart).toBeVisible()
    await chart.tap()
    await expect(page.locator('.bubble')).toBeVisible()
    await page.waitForTimeout(300)
    await expect(page.locator('.bubble')).toBeVisible()
    await page.getByRole('heading', { level: 1 }).tap()
    await expect(page.locator('.bubble')).toHaveCount(0)
    await context.close()
  })

  test('la fiche d’un bilan : résultats, modifier, supprimer', async ({ page }) => {
    await seedTests(page, [
      { date: day(3), lab: 'Labo du port', results: estradiolSeries[1]!.results },
    ])
    await withPath(page)
    await page.goto('/bloodtests')
    await page.getByRole('link', { name: /^\d+ \S+ \d{4}$/ }).click()
    await expect(page).toHaveURL('/bloodtests/1')
    await expect(page.getByText('Labo du port')).toBeVisible()
    await expect(page.locator('.results').getByText('142 pg/mL')).toBeVisible()

    page.once('dialog', (d) => d.accept())
    await page.getByRole('button', { name: 'Supprimer ce bilan' }).click()
    await expect(page).toHaveURL('/bloodtests')
    await expect(page.getByText('Pas encore de bilan.')).toBeVisible()
  })

  test('à 420 px : la liste, puis la valeur avec « Retour à la liste »', async ({ page }) => {
    await page.setViewportSize({ width: 420, height: 900 })
    await seedTests(page, estradiolSeries)
    await page.goto('/bloodtests')
    await page.getByRole('link', { name: /Œstradiol/ }).click()
    await expect(page.getByRole('link', { name: 'Retour à la liste' })).toBeVisible()
    await page.getByRole('link', { name: 'Retour à la liste' }).click()
    await expect(page).toHaveURL('/bloodtests')
  })
})

test.describe('Prises de sang : panneau de formulaire', () => {
  test.beforeEach(async ({ page }) => {
    await skipOnboarding(page)
  })

  test('/bloodtests/new ouvre le panneau, date préremplie', async ({ page }) => {
    await page.goto('/bloodtests/new')
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByLabel('Date')).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Enregistrer' })).toBeVisible()
    for (const group of ['Hormones', 'Sang', 'Organes'])
      await expect(dialog.getByText(group)).toBeVisible()
  })

  test('les erreurs exactes : date et résultat', async ({ page }) => {
    await page.goto('/bloodtests/new', { waitUntil: 'networkidle' })
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Date').fill('')
    await dialog.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(dialog.getByText('Choisis une date.')).toBeVisible()
    await expect(dialog.getByText('Entre au moins un résultat.')).toBeVisible()
    await expect(dialog.getByLabel('Date')).toBeFocused()
  })

  test('lecture en direct dès qu’une valeur est tapée, selon le parcours', async ({ page }) => {
    await page.goto('/onboarding')
    await withPath(page)
    await page.goto('/bloodtests/new', { waitUntil: 'networkidle' })
    const dialog = page.getByRole('dialog')
    const estradiol = dialog.getByLabel(/^Œstradiol/)
    await estradiol.fill('142')
    await expect(dialog.getByText('Dans ta cible')).toBeVisible()
    await estradiol.fill('250')
    await expect(dialog.getByText('Au-dessus de ta cible')).toBeVisible()
    await estradiol.fill('50')
    await expect(dialog.getByText('Sous ta cible')).toBeVisible()
  })

  test('sans parcours : aucune lecture en direct', async ({ page }) => {
    await page.goto('/bloodtests/new', { waitUntil: 'networkidle' })
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel(/^Œstradiol/).fill('142')
    await expect(dialog.getByText(/Dans ta cible|Au-dessus de ta cible|Sous ta cible/)).toHaveCount(
      0
    )
  })

  test('enregistrer avec plusieurs marqueurs, le labo et une photo du compte rendu', async ({
    page,
  }) => {
    await page.goto('/bloodtests/new', { waitUntil: 'networkidle' })
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel(/^Œstradiol/).fill('130')
    await dialog.getByLabel(/^Testostérone/).fill('0.3')
    await dialog.getByLabel('Labo').fill('Labo E2E')
    await dialog
      .getByLabel('Joindre une photo du compte rendu')
      .setInputFiles('e2e/fixtures/report.png')
    await expect(dialog.getByAltText('Photo du compte rendu')).toBeVisible()
    await dialog.getByRole('button', { name: 'Enregistrer' }).click()

    await expect(page).toHaveURL(/\/bloodtests\/\d+$/, { timeout: 15000 })
    await expect(page.getByText('Labo E2E')).toBeVisible()
    await expect(page.locator('.results').getByText('130 pg/mL')).toBeVisible()
    await expect(page.getByAltText('Photo du compte rendu')).toBeVisible()
  })

  test('modifier un bilan : la valeur change', async ({ page }) => {
    await seedTests(page, [
      { date: day(3), results: [{ marker: 'estradiol', value: 100, unit: 'pg/mL' }] },
    ])
    await page.goto('/bloodtests/1/edit', { waitUntil: 'networkidle' })
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByLabel(/^Œstradiol/)).toHaveValue('100')
    await dialog.getByLabel(/^Œstradiol/).fill('160')
    await dialog.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page).toHaveURL('/bloodtests/1')
    await expect(page.locator('.results').getByText('160 pg/mL')).toBeVisible()
  })
})
