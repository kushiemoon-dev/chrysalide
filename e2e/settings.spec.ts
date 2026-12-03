import { test, expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { skipOnboarding, seedRecord } from './helpers'

const created = new Date('2024-01-01')
const PIXEL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

const open = async (page: Page, section: string) => {
  await page.goto(`/settings?section=${section}`, { waitUntil: 'networkidle' })
}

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

test.describe('Réglages', () => {
  test.beforeEach(async ({ page }) => {
    await skipOnboarding(page)
  })

  test('le bandeau : rose sans sauvegarde, bleu après un export', async ({ page }) => {
    await page.goto('/settings', { waitUntil: 'networkidle' })
    const banner = page.locator('.banner')
    await expect(banner).toHaveClass(/\bp\b/)
    await expect(banner).toContainText("Tu n'as pas encore fait de sauvegarde.")

    const download = page.waitForEvent('download')
    await banner.getByRole('button', { name: 'Faire une sauvegarde' }).click()
    await download
    await expect(banner).toHaveClass(/\bb\b/)
    await expect(banner).toContainText("date d'aujourd'hui")
  })

  test('une sauvegarde de plus de 30 jours donne un bandeau rose avec le nombre de jours', async ({
    page,
  }) => {
    await page.goto('/onboarding')
    const old = new Date(Date.now() - 43 * 864e5).toISOString()
    await seedRecord(page, 'preferences', { key: 'lastBackupAt', value: old })
    await page.goto('/settings', { waitUntil: 'networkidle' })
    await expect(page.locator('.banner')).toHaveClass(/\bp\b/)
    await expect(page.locator('.banner')).toContainText('date de 43 jours')
  })

  test('Toi : le profil est enregistré et Aujourd’hui en tient compte', async ({ page }) => {
    await page.goto('/onboarding')
    await seedRecord(page, 'bloodTests', {
      id: 1,
      date: new Date(Date.now() - 5 * 864e5),
      results: [{ marker: 'estradiol', value: 142, unit: 'pg/mL' }],
      createdAt: created,
    })
    await open(page, 'you')
    await page.getByLabel('Prénom').fill('Nova')
    await page.getByLabel('Pronoms').fill('elle')
    await page.getByLabel('Début du traitement').fill('2025-03-01')
    await page.getByRole('radio', { name: 'Féminisant' }).check()
    await page.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page.getByText('Profil enregistré.')).toBeVisible()

    const [profile] = await readStore(page, 'userProfile')
    expect(profile).toMatchObject({
      firstName: 'Nova',
      pronouns: 'elle',
      targetGender: 'feminizing',
    })

    await page.goto('/')
    await expect(page.getByText(/Dans ta cible/)).toBeVisible()
  })

  test('« Pas encore décidé » n’affiche aucune cible sur Aujourd’hui', async ({ page }) => {
    await page.goto('/onboarding')
    await seedRecord(page, 'userProfile', {
      id: 1,
      targetGender: 'feminizing',
      createdAt: created,
      updatedAt: created,
    })
    await seedRecord(page, 'bloodTests', {
      id: 1,
      date: new Date(Date.now() - 5 * 864e5),
      results: [{ marker: 'estradiol', value: 142, unit: 'pg/mL' }],
      createdAt: created,
    })
    await open(page, 'you')
    await page.getByRole('radio', { name: 'Pas encore décidé' }).check()
    await page.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page.getByText('Profil enregistré.')).toBeVisible()
    await page.goto('/')
    await expect(page.getByText('Dernière prise de sang')).toBeVisible()
    await expect(page.getByText(/Dans ta cible|Au-dessus de ta cible|Sous ta cible/)).toHaveCount(0)
    const [profile] = await readStore(page, 'userProfile')
    expect(profile!.targetGender).toBeUndefined()
  })

  test('Apparence : thème à trois choix, langue, réduire les animations, masquer les photos', async ({
    page,
  }) => {
    await open(page, 'appearance')
    const modes = page.getByRole('group', { name: 'Thème' })
    for (const name of ['Clair', 'Sombre', 'Système'])
      await expect(modes.getByRole('button', { name, exact: true })).toBeVisible()
    await modes.getByRole('button', { name: 'Clair', exact: true }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')

    await page.getByRole('switch', { name: 'Réduire les animations' }).check()
    await expect(page.locator('html')).toHaveClass(/reduce-motion/)

    await page.getByRole('switch', { name: "Masquer les photos à l'ouverture" }).check()
    await expect
      .poll(
        async () =>
          (await readStore(page, 'preferences')).find((p) => p.key === 'hidePhotosOnOpen')?.value
      )
      .toBe(true)

    await page.getByLabel('Langue').selectOption('en')
    await expect(page.getByRole('heading', { name: 'Appearance' })).toBeVisible()
  })

  test('Rappels : état des notifications, rappels discrets, validation automatique, rendez-vous', async ({
    page,
  }) => {
    await open(page, 'reminders')
    // The state depends on the browser: supported and askable, blocked, or unsupported
    await expect(
      page.getByText(/Activer les notifications|Bloquées|ne sont pas supportées|Activées/).first()
    ).toBeVisible()

    await page.getByRole('switch', { name: 'Rappels discrets' }).check()
    await expect
      .poll(
        async () =>
          (await readStore(page, 'preferences')).find((p) => p.key === 'discreetReminders')?.value
      )
      .toBe(true)

    const auto = page.getByRole('switch', { name: /Validation automatique|automatique/i })
    await auto.check()
    expect(await page.evaluate(() => localStorage.getItem('medication-auto-validation'))).toBe(
      'true'
    )

    await expect(page.getByRole('link', { name: /Gérer mes rendez-vous/ })).toBeVisible()
  })

  test('Ce que tu vois : masquer Progression la retire du menu, les coûts se coupent', async ({
    page,
  }) => {
    await open(page, 'visible')
    const nav = page.getByTestId('side-nav')
    await expect(nav.getByRole('link', { name: 'Progression' })).toBeVisible()
    await page.getByRole('switch', { name: 'Progression' }).uncheck()
    await expect(nav.getByRole('link', { name: 'Progression' })).toHaveCount(0)
    await expect(page.getByRole('switch', { name: /Chirurgie/ })).toHaveCount(0)

    await page.getByRole('switch', { name: 'Suivi des coûts' }).check()
    expect(
      await page.evaluate(() => localStorage.getItem('chrysalide_cost_tracking_enabled'))
    ).toBe('true')
  })

  test('Tes données : inventaire, export avec et sans photos, import', async ({ page }) => {
    await page.goto('/onboarding')
    await seedRecord(page, 'physicalProgress', {
      id: 1,
      date: new Date(),
      photos: [PIXEL],
      createdAt: created,
    })
    await open(page, 'data')
    await expect(page.locator('.inventory li', { hasText: "Points d'étape" })).toContainText('1')

    const withPhotos = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Exporter un fichier' }).click()
    const first = await withPhotos
    const full = JSON.parse(readFileSync((await first.path())!, 'utf8'))
    expect(full.physicalProgress[0].photos).toHaveLength(1)

    await page.getByRole('switch', { name: 'Inclure les photos dans la sauvegarde' }).uncheck()
    const withoutPhotos = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Exporter un fichier' }).click()
    const second = await withoutPhotos
    const light = JSON.parse(readFileSync((await second.path())!, 'utf8'))
    expect(light.physicalProgress[0].photos ?? []).toHaveLength(0)

    // Import the full backup back into an emptied database
    await page.evaluate(() => indexedDB.deleteDatabase('ChrysalideDB'))
    await page.reload({ waitUntil: 'networkidle' })
    // The import ends with a page reload: wait for it before reading the database
    await Promise.all([
      page.waitForEvent('load'),
      page.locator('input[type="file"]').setInputFiles((await first.path())!),
    ])
    await page.waitForLoadState('networkidle')
    await expect.poll(async () => (await readStore(page, 'physicalProgress')).length).toBe(1)
  })

  test('Zone sensible : bloquée tant que le mot n’est pas tapé', async ({ page }) => {
    await open(page, 'danger')
    const erase = page.getByRole('button', { name: 'Tout effacer' })
    await expect(erase).toBeDisabled()
    await page.getByLabel('Mot de confirmation').fill('effacer')
    await expect(erase).toBeDisabled()
    await page.getByLabel('Mot de confirmation').fill('EFFACER')
    await expect(erase).toBeEnabled()
  })

  test('à 420 px : la liste des sections, puis la section avec « Retour à la liste »', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 420, height: 900 })
    await page.goto('/settings', { waitUntil: 'networkidle' })
    await page.getByRole('link', { name: 'Apparence' }).click()
    await expect(page.getByRole('link', { name: 'Retour à la liste' })).toBeVisible()
  })
})

test.describe('Réglages, zone sensible', () => {
  test('Tout effacer vide aussi le profil v2 gardé dans le navigateur', async ({ page }) => {
    await page.addInitScript(() => {
      if (sessionStorage.getItem('seeded')) return
      sessionStorage.setItem('seeded', '1')
      localStorage.setItem(
        'chrysalide-onboarding',
        JSON.stringify({ completed: true, currentStep: 3, profile: { transitionType: 'mtf' } })
      )
    })
    await page.goto('/settings?section=danger', { waitUntil: 'networkidle' })
    await page.getByLabel('Mot de confirmation').fill('EFFACER')
    await page.getByRole('button', { name: 'Tout effacer' }).click()
    await expect(page).toHaveURL(/\/onboarding/)
    expect(await page.evaluate(() => localStorage.getItem('chrysalide-onboarding'))).toBeNull()
  })
})
