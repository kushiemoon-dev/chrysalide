import { test, expect, type Page } from '@playwright/test'
import { skipOnboarding, seedRecord } from './helpers'

function daysAgo(n: number): Date {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d
}

const base = { createdAt: new Date('2024-01-01') }

// Open the app once so the database exists, then write straight into it
async function seedAppointments(page: Page, list: Record<string, unknown>[]) {
  await page.goto('/onboarding')
  let id = 1
  for (const a of list) await seedRecord(page, 'appointments', { ...base, id: id++, ...a })
}

test.describe('Rendez-vous : liste et fiche', () => {
  test.beforeEach(async ({ page }) => {
    await skipOnboarding(page)
  })

  test('base vide : invitation à ajouter un rendez-vous', async ({ page }) => {
    await page.goto('/appointments')
    await expect(page.getByText("Rien de prévu pour l'instant.")).toBeVisible()
    await expect(page.getByRole('link', { name: 'Nouveau rendez-vous' }).last()).toBeVisible()
  })

  test('« Ton année » montre les douze mois ; un clic sur un mois filtre la liste', async ({
    page,
  }) => {
    const target = new Date(new Date().getFullYear(), 11, 20)
    await seedAppointments(page, [
      { date: target, type: 'endocrinologist' },
      { date: new Date(new Date().getFullYear() + 1, 0, 10), type: 'nurse' },
    ])
    await page.goto('/appointments')
    await expect(
      page.getByRole('heading', { name: new RegExp(`Ton année ${new Date().getFullYear()}`) })
    ).toBeVisible()
    await expect(page.getByRole('button', { name: /^(janvier|décembre) :/ })).toHaveCount(2)

    await page.getByRole('button', { name: /^décembre :/ }).click()
    await expect(page.locator('.apt-type')).toHaveText(['Endocrinologue'])
    await page.getByRole('button', { name: /^mars :/ }).click()
    await expect(page.getByText('Aucun rendez-vous ce mois-ci.')).toBeVisible()
    await page.getByRole('button', { name: 'Tout voir' }).click()
    await expect(page.locator('.apt-type')).toHaveText(['Endocrinologue', 'Infirmier·e'])
  })

  test('la navigation d’année change l’année affichée', async ({ page }) => {
    await page.goto('/appointments')
    const next = new Date().getFullYear() + 1
    await page.getByRole('button', { name: 'Année suivante' }).click()
    await expect(page.getByRole('heading', { name: new RegExp(`Ton année ${next}`) })).toBeVisible()
  })

  test('onglets À venir et Passés, passés groupés par mois et du plus récent au plus ancien', async ({
    page,
  }) => {
    const recentDay = daysAgo(10)
    const olderDay = daysAgo(65)
    expect(
      recentDay.getFullYear() === olderDay.getFullYear() &&
        recentDay.getMonth() === olderDay.getMonth()
    ).toBe(false)
    await seedAppointments(page, [
      { date: recentDay, time: '16:00', type: 'endocrinologist' },
      { date: recentDay, time: '09:00', type: 'psychiatrist' },
      { date: olderDay, type: 'surgeon' },
      { date: daysAgo(-10), type: 'nurse' },
    ])
    await page.goto('/appointments')
    await expect(page.getByRole('button', { name: 'À venir (1)' })).toBeVisible()
    await expect(page.getByText('Infirmier·e').first()).toBeVisible()

    await page.getByRole('button', { name: 'Passés (3)' }).click()
    await expect(page.locator('.apt-type')).toHaveText([
      'Endocrinologue',
      'Psychiatre',
      'Chirurgien·ne',
    ])
    await expect(page.locator('.month-heading')).toHaveCount(2)
  })

  test('« À préparer » : ajout par Entrée, coche, compteur, persistance', async ({ page }) => {
    await seedAppointments(page, [{ date: daysAgo(-5), type: 'endocrinologist' }])
    await page.goto('/appointments/1')
    const add = page.getByLabel('Ajouter une chose à préparer')
    await add.fill('Carte vitale')
    await add.press('Enter')
    await add.fill('Dernier bilan')
    await add.press('Enter')
    await expect(page.getByText('0 sur 2')).toBeVisible()
    await page.getByRole('checkbox', { name: 'Carte vitale' }).check()
    await expect(page.getByText('1 sur 2')).toBeVisible()

    await page.reload()
    await expect(page.getByText('1 sur 2')).toBeVisible()
    await expect(page.getByRole('checkbox', { name: 'Carte vitale' })).toBeChecked()
  })

  test('« Annuler ce rendez-vous » demande confirmation puis supprime', async ({ page }) => {
    await seedAppointments(page, [{ date: daysAgo(-5), type: 'nurse' }])
    await page.goto('/appointments/1')
    page.once('dialog', (d) => d.dismiss())
    await page.getByRole('button', { name: 'Annuler ce rendez-vous' }).click()
    await expect(page).toHaveURL('/appointments/1')

    page.once('dialog', (d) => d.accept())
    await page.getByRole('button', { name: 'Annuler ce rendez-vous' }).click()
    await expect(page).toHaveURL('/appointments')
    await expect(page.getByText("Rien de prévu pour l'instant.")).toBeVisible()
  })

  test('rendez-vous passé : la note est gardée, « Reprendre rendez-vous » préremplit sans date ni note', async ({
    page,
  }) => {
    await seedAppointments(page, [
      {
        date: daysAgo(7),
        type: 'endocrinologist',
        doctor: 'Dr Reprise',
        location: 'Cabinet du port',
        notes: 'ancienne note',
      },
    ])
    await page.goto('/appointments/1')
    await page.getByLabel("Comment ça s'est passé ?").fill('Tout va bien, bilan dans 3 mois.')
    await page.getByRole('button', { name: 'Garder cette note' }).click()
    await expect(page.getByText('Note gardée.')).toBeVisible()
    await page.reload()
    await expect(page.getByLabel("Comment ça s'est passé ?")).toHaveValue(
      'Tout va bien, bilan dans 3 mois.'
    )

    await page.getByRole('link', { name: 'Reprendre rendez-vous' }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByLabel('Lieu')).toHaveValue('Cabinet du port')
    await expect(dialog.getByLabel('Médecin / Praticien·ne')).toHaveValue('Dr Reprise')
    await expect(dialog.getByLabel('Notes')).toHaveValue('')
  })

  test('à 420 px : la liste, puis la fiche avec « Retour à la liste »', async ({ page }) => {
    await page.setViewportSize({ width: 420, height: 900 })
    await seedAppointments(page, [{ date: daysAgo(-5), type: 'psychologist' }])
    await page.goto('/appointments')
    await page.getByRole('link', { name: /Psychologue/ }).click()
    await expect(page).toHaveURL('/appointments/1')
    await page.getByRole('link', { name: 'Retour à la liste' }).click()
    await expect(page).toHaveURL('/appointments')
  })
})

test.describe('Rendez-vous : panneau de formulaire', () => {
  test.beforeEach(async ({ page }) => {
    await skipOnboarding(page)
  })

  test('ajouter un rendez-vous par le panneau ouvre sa fiche', async ({ page }) => {
    await page.goto('/appointments/new', { waitUntil: 'networkidle' })
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Lieu').fill('Hôpital Nord')
    await dialog.getByLabel('Date').fill('2030-05-04')
    await dialog.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page).toHaveURL(/\/appointments\/\d+$/, { timeout: 15000 })
    await expect(page.getByText('Hôpital Nord').first()).toBeVisible()
  })

  test('sans date : erreur sous le champ, focus sur la date', async ({ page }) => {
    await page.goto('/appointments/new', { waitUntil: 'networkidle' })
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Date').fill('')
    await dialog.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(dialog.getByText('Choisis une date.')).toBeVisible()
    await expect(dialog.getByLabel('Date')).toBeFocused()
  })

  test('modifier un rendez-vous', async ({ page }) => {
    await seedAppointments(page, [{ date: daysAgo(-5), type: 'nurse', location: 'Avant' }])
    await page.goto('/appointments/1/edit', { waitUntil: 'networkidle' })
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Lieu').fill('Après')
    await dialog.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page).toHaveURL('/appointments/1')
    await expect(page.getByText('Après').first()).toBeVisible()
  })

  test('le champ coût est masqué par défaut et apparaît quand le suivi est activé', async ({
    page,
  }) => {
    await page.goto('/appointments/new')
    await expect(page.getByLabel('Reste à charge (€)')).toHaveCount(0)
    await page.evaluate(() => localStorage.setItem('chrysalide_cost_tracking_enabled', 'true'))
    await page.reload()
    await expect(page.getByLabel('Reste à charge (€)')).toBeVisible()
  })

  test('« Resté à ta charge » reste masqué si le suivi est désactivé après coup', async ({
    page,
  }) => {
    await page.goto('/appointments/new')
    await page.evaluate(() => localStorage.setItem('chrysalide_cost_tracking_enabled', 'true'))
    await page.reload()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Date').fill(`${new Date().getFullYear()}-01-01`)
    await dialog.getByLabel('Reste à charge (€)').fill('42.5')
    await dialog.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page).toHaveURL(/\/appointments\/\d+$/, { timeout: 15000 })
    await expect(page.getByText('42,50 €').first()).toBeVisible()

    await page.evaluate(() => localStorage.removeItem('chrysalide_cost_tracking_enabled'))
    await page.reload()
    await expect(page.getByText('42,50 €')).toHaveCount(0)
  })
})

test.describe('Rendez-vous liés à un objectif', () => {
  test.beforeEach(async ({ page }) => {
    await skipOnboarding(page)
  })

  test('les RDV liés à un objectif sont triés par date+heure décroissant (AC-4)', async ({
    page,
  }) => {
    const title = 'Objectif avec RDV E2E'
    await page.goto('/objectives/new', { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: /Personnalisé|Custom/i }).click()
    await page.locator('#title').click()
    await page.locator('#title').pressSequentially(title)
    await page.locator('#category').selectOption({ label: 'Administratif' })
    await page.getByRole('button', { name: 'Enregistrer' }).click()

    await expect(page).toHaveURL(/\/objectives\/\d+$/, { timeout: 15000 })
    const objectiveId = Number(page.url().match(/\/objectives\/(\d+)$/)![1])

    await seedRecord(page, 'appointments', {
      ...base,
      date: daysAgo(20),
      type: 'endocrinologist',
      doctor: 'Dr Ancien',
      objectiveId,
    })
    await seedRecord(page, 'appointments', {
      ...base,
      date: daysAgo(5),
      type: 'psychiatrist',
      doctor: 'Dr Récent',
      objectiveId,
    })
    await page.reload()

    await expect(page.locator('.appointment-who')).toHaveText(['Dr Récent', 'Dr Ancien'])
  })
})
