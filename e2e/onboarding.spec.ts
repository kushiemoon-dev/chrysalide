import { test, expect, type Page } from '@playwright/test'

async function readStore(page: Page, store: string) {
  return page.evaluate(
    (name) =>
      new Promise<Record<string, unknown>[]>((resolve, reject) => {
        const req = indexedDB.open('ChrysalideDB')
        req.onerror = () => reject(req.error)
        req.onsuccess = () => {
          const all = req.result.transaction(name).objectStore(name).getAll()
          all.onsuccess = () => resolve(all.result)
        }
      }),
    store
  )
}

test.describe('Premiers pas', () => {
  test('la première étape se charge, plein écran, sans menu', async ({ page }) => {
    await page.goto('/onboarding', { waitUntil: 'networkidle' })
    await expect(page.getByRole('heading', { name: 'Bienvenue sur Chrysalide' })).toBeVisible()
    await expect(page.getByText('Étape 1 sur 6')).toBeVisible()
    await expect(page.getByTestId('side-nav')).toHaveCount(0)
  })

  test('à 1280 px la page prend la largeur de la grille, pas celle du texte', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/onboarding', { waitUntil: 'networkidle' })
    const box = await page.locator('main').first().boundingBox()
    expect(box?.width ?? 0).toBeGreaterThan(900)
  })

  test('parcours complet jusqu’aux confettis et à Aujourd’hui', async ({ page }) => {
    await page.goto('/onboarding', { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: 'Continuer' }).click()

    await page.getByLabel('Prénom').fill('Nova')
    await page.getByLabel('Pronoms').fill('elle')
    await page.getByRole('button', { name: 'Continuer' }).click()

    await page.getByRole('radio', { name: 'Féminisant' }).check()
    await page.getByLabel('Début du traitement').fill('2025-03-01')
    await page.getByRole('button', { name: 'Continuer' }).click()

    await page.getByRole('switch', { name: 'Journal' }).uncheck()
    await page.getByRole('button', { name: 'Continuer' }).click()

    await page.getByLabel('Nom du traitement').fill('Estradiol gel')
    await page.getByRole('button', { name: 'Continuer' }).click()

    await expect(page.getByRole('heading', { name: 'Tout est prêt' })).toBeVisible()
    await expect(page.getByText('Nova')).toBeVisible()
    await page.getByRole('button', { name: 'Ouvrir Chrysalide' }).click()
    await expect(page).toHaveURL('/', { timeout: 15000 })

    await expect(page.getByTestId('side-nav').getByRole('link', { name: 'Journal' })).toHaveCount(0)
    await expect(
      page.getByTestId('side-nav').getByRole('link', { name: 'Traitements' })
    ).toBeVisible()

    const [profile] = await readStore(page, 'userProfile')
    expect(profile).toMatchObject({
      firstName: 'Nova',
      pronouns: 'elle',
      targetGender: 'feminizing',
    })
    const [med] = await readStore(page, 'medications')
    expect(med).toMatchObject({ name: 'Estradiol gel', draft: true, isActive: true })
    const hidden = (await readStore(page, 'preferences')).find((p) => p.key === 'hiddenPages')
    expect(hidden?.value).toEqual(['journal'])

    // The draft has no dose slot: Today invites to nothing yet
    await expect(page.getByRole('button', { name: "C'est fait" })).toHaveCount(0)
  })

  test('« Passer » depuis la première étape mène à Aujourd’hui', async ({ page }) => {
    await page.goto('/onboarding', { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: 'Passer' }).click()
    await expect(page).toHaveURL('/')
    expect(await page.evaluate(() => localStorage.getItem('chrysalide-onboarding'))).toContain(
      '"completed":true'
    )
  })

  test('le choix des pages ne se passe pas', async ({ page }) => {
    await page.goto('/onboarding', { waitUntil: 'networkidle' })
    for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Continuer' }).click()
    await expect(
      page.getByRole('heading', { name: "Qu'est-ce que tu veux suivre ?" })
    ).toBeVisible()
    await expect(page.getByRole('button', { name: 'Passer' })).toHaveCount(0)
  })

  test('« Pas encore décidé » ne pose aucun parcours', async ({ page }) => {
    await page.goto('/onboarding', { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: 'Continuer' }).click()
    await page.getByLabel('Prénom').fill('Sam')
    await page.getByRole('button', { name: 'Continuer' }).click()
    await expect(page.getByRole('radio', { name: /Pas encore décidé/ })).toBeChecked()
    for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Continuer' }).click()
    await page.getByRole('button', { name: 'Ouvrir Chrysalide' }).click()
    await expect(page).toHaveURL('/', { timeout: 15000 })
    const [profile] = await readStore(page, 'userProfile')
    expect(profile!.firstName).toBe('Sam')
    expect(profile!.targetGender).toBeUndefined()
  })

  test('le Blåhaj se colore d’une étape à l’autre', async ({ page }) => {
    await page.goto('/onboarding', { waitUntil: 'networkidle' })
    await expect(page.getByRole('img', { name: 'Blåhaj, 0 %' })).toBeVisible()
    await page.getByRole('button', { name: 'Continuer' }).click()
    await expect(page.getByRole('img', { name: 'Blåhaj, 20 %' })).toBeVisible()
    await page.getByRole('button', { name: 'Continuer' }).click()
    await expect(page.getByRole('img', { name: 'Blåhaj, 40 %' })).toBeVisible()
  })

  test('« J’ai déjà une sauvegarde » ouvre l’import, un mauvais fichier est signalé', async ({
    page,
  }) => {
    await page.goto('/onboarding', { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: "J'ai déjà une sauvegarde" }).click()
    await expect(page.getByRole('button', { name: 'Choisir un fichier' })).toBeVisible()
    await page.locator('input[type="file"]').setInputFiles({
      name: 'mauvais.json',
      mimeType: 'application/json',
      buffer: Buffer.from('pas du json'),
    })
    await expect(page.getByText("Ce fichier n'a pas pu être importé.")).toBeVisible()
  })

  test('un onboarding déjà complété redirige vers /', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'chrysalide-onboarding',
        JSON.stringify({ completed: true, currentStep: 5 })
      )
    })
    await page.goto('/onboarding')
    await expect(page).toHaveURL('/')
  })
})
