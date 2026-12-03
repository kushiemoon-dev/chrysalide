import { test, expect, type Page } from '@playwright/test'
import { skipOnboarding, seedRecord } from './helpers'

function daysAgo(n: number): Date {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d
}

async function waitForLogCount(page: Page, min: number) {
  await page.waitForFunction(
    (min) =>
      new Promise((resolve) => {
        const req = indexedDB.open('ChrysalideDB')
        req.onsuccess = () => {
          const tx = req.result.transaction('medicationLogs', 'readonly')
          tx.objectStore('medicationLogs').count().onsuccess = (e) =>
            resolve((e.target as IDBRequest<number>).result >= min)
        }
        req.onerror = () => resolve(false)
      }),
    min,
    { timeout: 15000 }
  )
}

async function getAllLogs(page: Page) {
  return page.evaluate(
    () =>
      new Promise<{ medicationId: number; timestamp: string; notes?: string }[]>((resolve) => {
        const req = indexedDB.open('ChrysalideDB')
        req.onsuccess = () => {
          const tx = req.result.transaction('medicationLogs', 'readonly')
          tx.objectStore('medicationLogs').getAll().onsuccess = (e) =>
            resolve(
              (
                e.target as IDBRequest<
                  { medicationId: number; timestamp: string; notes?: string }[]
                >
              ).result
            )
        }
      })
  )
}

async function getMedicationStock(page: Page, name: string) {
  return page.evaluate(
    (name) =>
      new Promise<number | undefined>((resolve) => {
        const req = indexedDB.open('ChrysalideDB')
        req.onsuccess = () => {
          const tx = req.result.transaction('medications', 'readonly')
          tx.objectStore('medications').getAll().onsuccess = (e) => {
            const meds = (e.target as IDBRequest<{ name: string; stock?: number }[]>).result
            resolve(meds.find((m) => m.name === name)?.stock)
          }
        }
      }),
    name
  )
}

test.describe('Ajout de médicament', () => {
  test.beforeEach(async ({ page }) => {
    await skipOnboarding(page)
  })

  test('le formulaire de nouveau médicament se charge', async ({ page }) => {
    await page.goto('/medications/new')
    await expect(page.getByLabel('Nom du médicament')).toBeVisible()
    await expect(page.getByLabel('Dosage')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Enregistrer' })).toBeVisible()
  })

  test('ajouter un médicament avec les champs obligatoires', async ({ page }) => {
    // networkidle: clicking Enregistrer before the client JS has attached
    // the submit handler falls through to a native form GET (same cold-start
    // race documented in bloodtests.spec.ts and objectives.spec.ts).
    await page.goto('/medications/new', { waitUntil: 'networkidle' })

    // Use pressSequentially for React 19 controlled inputs
    await page.locator('#name').click()
    await page.locator('#name').pressSequentially('Estradiol test E2E')
    await page.locator('#dosage').click()
    await page.locator('#dosage').pressSequentially('2')

    // Verify fields are filled before submitting
    await expect(page.locator('#name')).toHaveValue('Estradiol test E2E')
    await expect(page.locator('#dosage')).toHaveValue('2')

    // Submit
    await page.getByRole('button', { name: 'Enregistrer' }).click()

    // Should redirect to medications list (DB operations can take a moment)
    await expect(page).toHaveURL('/medications', { timeout: 15000 })
  })

  test('affiche une erreur si nom ou dosage manquant', async ({ page }) => {
    await page.goto('/medications/new')

    // Submit without filling required fields
    await page.getByRole('button', { name: 'Enregistrer' }).click()

    // Should stay on the form page
    await expect(page).toHaveURL(/\/medications\/new/)
  })

  test("le champ date de début est pré-rempli avec aujourd'hui", async ({ page }) => {
    await page.goto('/medications/new')
    const today = new Date().toISOString().split('T')[0]!
    const startDateInput = page.locator('input[type="date"]').first()
    await expect(startDateInput).toHaveValue(today)
  })

  test('le formulaire a un lien Annuler vers la liste', async ({ page }) => {
    await page.goto('/medications/new')
    const cancelLink = page.getByRole('link', { name: 'Annuler' })
    await expect(cancelLink).toBeVisible()
    await expect(cancelLink).toHaveAttribute('href', '/medications')
  })
})

const baseMed = {
  type: 'estrogen',
  dosage: 1,
  unit: 'mg',
  frequency: '1x/jour',
  method: 'pill',
  isActive: true,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
}

// Open the app once so the database exists, then write straight into it
async function seedMedication(page: Page, med: Record<string, unknown>) {
  await page.goto('/onboarding')
  await seedRecord(page, 'medications', { ...baseMed, ...med })
}

test.describe('Rattrapage de la validation automatique', () => {
  test.beforeEach(async ({ page }) => {
    await skipOnboarding(page)
    await page.addInitScript(() => {
      localStorage.setItem('medication-auto-validation', 'true')
      // Repère du dernier rattrapage bien avant le traitement du test, pour que
      // le rattrapage remonte jusqu'au début du traitement et non à hier seulement.
      const since = new Date()
      since.setDate(since.getDate() - 30)
      localStorage.setItem('chrysalide_auto_validation_since', since.toISOString())
    })
  })

  test('valide les prises manquées depuis le début du traitement, pas seulement la veille', async ({
    page,
  }) => {
    await seedMedication(page, { id: 1, name: 'Test rattrapage E2E', startDate: daysAgo(3) })
    await page.goto('/medications')
    await waitForLogCount(page, 3)

    const logs = await getAllLogs(page)
    const loggedDays = logs.map((l) => new Date(l.timestamp).toISOString().split('T')[0])
    for (const n of [1, 2]) {
      expect(loggedDays).toContain(daysAgo(n).toISOString().split('T')[0])
    }
  })

  test('valide aussi en ouvrant directement la fiche (AC-9)', async ({ page }) => {
    // Hier tomberait dans le mois précédent le 1er : la grille n'affiche que le mois courant.
    test.skip(new Date().getDate() === 1, 'yesterday falls in the previous month on the 1st')

    await seedMedication(page, { id: 1, name: 'Fiche directe E2E', startDate: daysAgo(5) })
    await page.goto('/medications/1')
    await waitForLogCount(page, 5)

    await page.getByRole('button', { name: new RegExp(`^${daysAgo(1).getDate()}\\b`) }).click()
    await expect(page.getByRole('checkbox').first()).toBeChecked()

    const logs = await getAllLogs(page)
    const yesterdayKey = daysAgo(1).toISOString().split('T')[0]
    const yesterdayLog = logs.find(
      (l) => new Date(l.timestamp).toISOString().split('T')[0] === yesterdayKey
    )
    expect(yesterdayLog?.notes).toBe('Auto-validé')
  })

  test("Aujourd'hui ne propose plus une dose déjà auto-validée (AC-10)", async ({ page }) => {
    test.skip(new Date().getHours() < 9, "depends on today's dose already being past 09:00")

    await seedMedication(page, { id: 1, name: 'Dashboard E2E', startDate: daysAgo(5) })
    await page.goto('/')
    await waitForLogCount(page, 6)

    await expect(page.getByRole('button', { name: "C'est fait" })).toHaveCount(0)
  })

  test('ne duplique aucune dose en visitant plusieurs écrans, stock décrémenté une fois par dose (AC-11)', async ({
    page,
  }) => {
    const initialStock = 20
    await seedMedication(page, {
      id: 1,
      name: 'Multi-écrans E2E',
      startDate: daysAgo(5),
      stock: initialStock,
    })

    await page.goto('/')
    await page.getByTestId('side-nav').getByRole('link', { name: 'Traitements' }).click()
    await expect(page).toHaveURL('/medications')
    await page.getByRole('link', { name: /^Multi-écrans E2E/ }).click()
    await expect(page).toHaveURL('/medications/1')
    await page.getByTestId('side-nav').getByRole('link', { name: "Aujourd'hui" }).click()
    await page.getByTestId('side-nav').getByRole('link', { name: 'Traitements' }).click()

    await waitForLogCount(page, 5)
    const logs = await getAllLogs(page)
    const dayKeys = logs.map((l) => new Date(l.timestamp).toISOString().split('T')[0])
    expect(new Set(dayKeys).size).toBe(dayKeys.length)
    expect(await getMedicationStock(page, 'Multi-écrans E2E')).toBe(initialStock - logs.length)
  })
})

test.describe('Rattrapage désactivé', () => {
  test.beforeEach(async ({ page }) => {
    await skipOnboarding(page)
  })

  test('ne valide aucune prise quand le rattrapage est désactivé (AC-12)', async ({ page }) => {
    await seedMedication(page, { id: 1, name: 'Désactivé E2E', startDate: daysAgo(5) })
    await page.goto('/')
    await page.getByTestId('side-nav').getByRole('link', { name: 'Traitements' }).click()
    await page.getByRole('link', { name: /^Désactivé E2E/ }).click()
    await expect(page.getByRole('heading', { name: 'Désactivé E2E' })).toBeVisible()
    await page.waitForLoadState('networkidle')

    expect(await getAllLogs(page)).toHaveLength(0)
  })

  test('un traitement arrêté sans prise n’a ni « Valider le mois » ni prise ajoutée (AC-14)', async ({
    page,
  }) => {
    await seedMedication(page, {
      id: 1,
      name: 'Inactif E2E',
      startDate: new Date(),
      isActive: false,
    })
    await page.goto('/medications/1')
    await expect(page.getByRole('heading', { name: 'Inactif E2E' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Valider le mois' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Noter une prise' })).toHaveCount(0)
    expect(await getAllLogs(page)).toHaveLength(0)
  })
})

test.describe('Liste et fiche', () => {
  test.beforeEach(async ({ page }) => {
    await skipOnboarding(page)
  })

  test('base vide : invitation à ajouter un traitement', async ({ page }) => {
    await page.goto('/medications')
    await expect(page.getByText('Pas encore de traitement.')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Ajouter un traitement' }).last()).toBeVisible()
  })

  test('la frise ouvre le traitement au clic, la liste donne son étiquette', async ({ page }) => {
    await seedMedication(page, {
      id: 1,
      name: 'Estradiol E2E',
      startDate: daysAgo(40),
      stock: 3,
      stockAlert: 5,
    })
    await seedRecord(page, 'medications', {
      ...baseMed,
      id: 2,
      name: 'Ancien E2E',
      startDate: daysAgo(90),
      endDate: daysAgo(30),
      isActive: false,
    })
    await page.goto('/medications')
    await expect(page.getByText('À racheter')).toBeVisible()
    await expect(page.getByText('Arrêté')).toBeVisible()

    await page.getByRole('link', { name: 'Ouvrir Estradiol E2E' }).click()
    await expect(page).toHaveURL('/medications/1')
    await expect(page.getByRole('heading', { name: 'Estradiol E2E' })).toBeVisible()
  })

  test("« J'ai racheté une boîte » demande la taille la première fois, puis ajoute directement", async ({
    page,
  }) => {
    await seedMedication(page, { id: 1, name: 'Stock E2E', startDate: daysAgo(1), stock: 2 })
    await page.goto('/medications/1')
    await page.getByRole('button', { name: "J'ai racheté une boîte" }).click()
    await page.getByLabel('Combien dans une boîte ?').fill('30')
    await page.getByRole('button', { name: 'Ajouter au stock' }).click()
    await expect(page.getByText('Stock mis à jour.')).toBeVisible()
    await expect.poll(() => getMedicationStock(page, 'Stock E2E')).toBe(32)

    await page.getByRole('button', { name: "J'ai racheté une boîte" }).click()
    await expect.poll(() => getMedicationStock(page, 'Stock E2E')).toBe(62)
    await expect(page.getByLabel('Combien dans une boîte ?')).toHaveCount(0)
  })

  test('le mois se navigue d’un mois à l’autre', async ({ page }) => {
    await seedMedication(page, { id: 1, name: 'Mois E2E', startDate: daysAgo(1) })
    await page.goto('/medications/1')
    const title = page.getByRole('heading', { level: 2 }).filter({ hasText: 'jour par jour' })
    const before = await title.textContent()
    await page.getByRole('button', { name: 'Mois précédent' }).click()
    await expect(title).not.toHaveText(before ?? '')
    await page.getByRole('button', { name: 'Mois suivant' }).click()
    await expect(title).toHaveText(before ?? '')
  })

  test('un gel montre la rotation des zones, un comprimé non', async ({ page }) => {
    await seedMedication(page, { id: 1, name: 'Gel E2E', method: 'gel', startDate: daysAgo(1) })
    await seedRecord(page, 'medications', {
      ...baseMed,
      id: 2,
      name: 'Cachet E2E',
      startDate: daysAgo(1),
    })
    await page.goto('/medications/1')
    await expect(page.getByRole('heading', { name: "Où l'appliquer" })).toBeVisible()
    await expect(page.getByText('Demain')).toBeVisible()
    await page.goto('/medications/2')
    await expect(page.getByRole('heading', { name: 'Ton rythme' })).toBeVisible()
    await expect(page.getByRole('heading', { name: "Où l'appliquer" })).toHaveCount(0)
  })

  test('noter une prise par le panneau, avec ce qu’on a remarqué', async ({ page }) => {
    await seedMedication(page, { id: 1, name: 'Prise E2E', startDate: daysAgo(10) })
    await page.goto('/medications/1')
    await page.getByRole('button', { name: 'Noter une prise' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Ce que tu as remarqué').fill('Un peu de fatigue')
    await dialog.getByRole('button', { name: 'Enregistrer la prise' }).click()
    await expect(page.getByText('Prise notée.')).toBeVisible()
    await expect(page.getByText('Un peu de fatigue')).toBeVisible()
    expect((await getAllLogs(page)).length).toBeGreaterThanOrEqual(1)
  })

  test('supprimer un traitement avec confirmation', async ({ page }) => {
    await seedMedication(page, { id: 1, name: 'Suppr E2E', startDate: daysAgo(1) })
    await page.goto('/medications/1')
    page.once('dialog', (d) => d.accept())
    await page.getByRole('button', { name: 'Supprimer ce traitement' }).click()
    await expect(page).toHaveURL('/medications')
    await expect(page.getByText('Pas encore de traitement.')).toBeVisible()
  })

  test('à 420 px : la liste, puis la fiche avec « Retour à la liste »', async ({ page }) => {
    await page.setViewportSize({ width: 420, height: 900 })
    await seedMedication(page, { id: 1, name: 'Mobile E2E', startDate: daysAgo(1) })
    await page.goto('/medications')
    await expect(page.getByRole('heading', { name: 'Mobile E2E' })).toBeHidden()
    await page.getByRole('link', { name: /^Mobile E2E/ }).click()
    await expect(page.getByRole('heading', { name: 'Mobile E2E' })).toBeVisible()
    await page.getByRole('link', { name: 'Retour à la liste' }).click()
    await expect(page).toHaveURL('/medications')
  })
})
