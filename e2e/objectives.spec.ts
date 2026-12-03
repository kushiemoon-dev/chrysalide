import { test, expect, type Page } from '@playwright/test'
import { skipOnboarding, seedRecord } from './helpers'

const created = new Date('2024-01-01')

async function seedGoal(
  page: Page,
  id: number,
  title: string,
  steps: { title: string; achieved: boolean }[],
  extra: Record<string, unknown> = {}
) {
  await seedRecord(page, 'objectives', {
    id,
    title,
    category: 'medical',
    status: 'in_progress',
    createdAt: created,
    updatedAt: created,
    ...extra,
  })
  for (const [order, step] of steps.entries())
    await seedRecord(page, 'milestones', {
      id: id * 100 + order,
      objectiveId: id,
      order,
      createdAt: created,
      ...step,
    })
}

test.describe('Objectifs', () => {
  test.beforeEach(async ({ page }) => {
    await skipOnboarding(page)
  })

  test('affiche un état vide sans objectif', async ({ page }) => {
    await page.goto('/objectives')
    await expect(page.getByText('Aucun objectif en cours.')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Nouvel objectif' }).last()).toBeVisible()
  })

  test('redirige /acts vers /objectives', async ({ page }) => {
    await page.goto('/acts')
    await expect(page).toHaveURL('/objectives')
  })

  test('crée un objectif personnalisé avec des étapes et le retrouve dans la liste', async ({
    page,
  }) => {
    await page.goto('/objectives/new', { waitUntil: 'networkidle' })
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Écrire le tien' }).click()
    await dialog.getByLabel('Titre').fill('Changer de prénom')
    await dialog.getByLabel('Catégorie', { exact: true }).selectOption({ label: 'Administratif' })
    const add = dialog.getByLabel('Ajouter une étape')
    await add.fill('Constituer le dossier')
    await add.press('Enter')
    await add.fill('Déposer en mairie')
    await add.press('Enter')
    await dialog.getByRole('button', { name: 'Enregistrer' }).click()

    await expect(page).toHaveURL(/\/objectives\/\d+$/, { timeout: 15000 })
    await expect(page.getByRole('heading', { name: 'Changer de prénom' })).toBeVisible()
    await expect(page.getByText('Constituer le dossier').first()).toBeVisible()
    await expect(page.getByText('0 sur 2')).toBeVisible()
  })

  test('sans titre : erreur sous le champ, focus dessus', async ({ page }) => {
    await page.goto('/objectives/new', { waitUntil: 'networkidle' })
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Écrire le tien' }).click()
    await dialog.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(dialog.getByText("Donne un titre à l'objectif.")).toBeVisible()
    await expect(dialog.getByLabel('Titre')).toBeFocused()
  })

  test('sans parcours : les modèles communs seulement', async ({ page }) => {
    await page.goto('/objectives/new', { waitUntil: 'networkidle' })
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByText('Parcours commun')).toBeVisible()
    await expect(dialog.getByText('Parcours féminisant')).toHaveCount(0)
    await expect(dialog.getByText('Parcours masculinisant')).toHaveCount(0)
  })

  test('avec un parcours féminisant : ses modèles et les communs, un modèle préremplit', async ({
    page,
  }) => {
    await page.goto('/onboarding')
    await seedRecord(page, 'userProfile', {
      id: 1,
      targetGender: 'feminizing',
      createdAt: created,
      updatedAt: created,
    })
    await page.goto('/objectives/new', { waitUntil: 'networkidle' })
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByText('Parcours féminisant')).toBeVisible()
    await expect(dialog.getByText('Parcours masculinisant')).toHaveCount(0)
    await dialog
      .getByRole('button', { name: /Changement de prénom|prénom/i })
      .first()
      .click()
    await expect(dialog.getByLabel('Titre')).not.toHaveValue('')
  })

  test('le chemin, la prochaine étape et la progression', async ({ page }) => {
    await page.goto('/onboarding')
    await seedGoal(page, 1, 'THS suivi', [
      { title: 'Consultation', achieved: true },
      { title: 'Prise de sang', achieved: false },
      { title: 'Ordonnance', achieved: false },
    ])
    await page.goto('/objectives/1')
    await expect(page.getByRole('heading', { name: 'Prochaine étape' })).toBeVisible()
    await expect(page.locator('p.next')).toHaveText('Prise de sang')
    await expect(page.getByText('Avancement : 33 %').first()).toBeVisible()
    await expect(page.getByText('1 étapes sur 3')).toBeVisible()
  })

  test('une étape se renomme et reçoit une date prévue', async ({ page }) => {
    await page.goto('/onboarding')
    await seedGoal(page, 1, 'THS suivi', [
      { title: 'Prise de sang', achieved: false },
      { title: 'Ordonnance', achieved: false },
    ])
    await page.goto('/objectives/1', { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: 'Modifier : Prise de sang' }).click()
    await page.getByLabel('Texte de l’étape').fill('Bilan sanguin')
    await page.getByLabel('Date prévue').fill('2027-03-10')
    await page.getByRole('button', { name: 'Enregistrer', exact: true }).click()

    await expect(
      page.locator('.checklist').getByText('Bilan sanguin', { exact: true })
    ).toBeVisible()
    await expect(page.getByText(/prévu le 10 mars 2027/)).toBeVisible()
    // The edit is stored: it survives a reload
    await page.reload({ waitUntil: 'networkidle' })
    await expect(
      page.locator('.checklist').getByText('Bilan sanguin', { exact: true })
    ).toBeVisible()
    await expect(page.getByText(/prévu le 10 mars 2027/)).toBeVisible()
  })

  test('cocher la dernière étape lance la célébration et range l’objectif dans « Déjà accompli »', async ({
    page,
  }) => {
    await page.goto('/onboarding')
    await seedGoal(page, 1, 'Presque fini', [
      { title: 'Étape un', achieved: true },
      { title: 'Étape deux', achieved: false },
    ])
    await page.goto('/objectives/1')
    await page.getByRole('checkbox', { name: 'Étape deux' }).check()
    const celebration = page.getByRole('dialog')
    await expect(celebration.getByText('Objectif atteint !')).toBeVisible()
    await celebration.getByRole('button', { name: 'Continuer' }).click()
    await expect(page.getByRole('heading', { name: 'Déjà accompli' })).toBeVisible()
  })

  test('mettre en pause puis reprendre', async ({ page }) => {
    await page.goto('/onboarding')
    await seedGoal(page, 1, 'À mettre en pause', [{ title: 'Une étape', achieved: false }])
    await page.goto('/objectives/1')
    await page.getByRole('button', { name: 'Mettre en pause' }).click()
    await expect(page.getByLabel('Statut')).toHaveValue('paused')
    await page.getByRole('button', { name: 'Reprendre' }).click()
    await expect(page.getByLabel('Statut')).toHaveValue('in_progress')
  })

  test('ajouter et retirer une étape depuis la fiche', async ({ page }) => {
    await page.goto('/onboarding')
    await seedGoal(page, 1, 'Étapes', [{ title: 'Première', achieved: false }])
    await page.goto('/objectives/1')
    const add = page.getByLabel('Ajouter une étape')
    await add.fill('Seconde')
    await add.press('Enter')
    await expect(page.getByRole('checkbox', { name: 'Seconde' })).toBeVisible()
    await page.getByRole('button', { name: /Retirer\s*: Première/ }).click()
    await expect(page.getByRole('checkbox', { name: 'Première' })).toHaveCount(0)
  })

  test('filtre par catégorie', async ({ page }) => {
    await page.goto('/onboarding')
    await seedGoal(page, 1, 'Objectif médical', [])
    await seedGoal(page, 2, 'Objectif social', [], { category: 'social' })
    await page.goto('/objectives')
    await expect(page.locator('.what b')).toHaveCount(2)
    await page.getByRole('button', { name: 'Social', exact: true }).click()
    await expect(page.locator('.what b')).toHaveText(['Objectif social'])
  })

  test('supprime un objectif', async ({ page }) => {
    await page.goto('/onboarding')
    await seedGoal(page, 1, 'À supprimer', [])
    await page.goto('/objectives/1')
    page.once('dialog', (d) => d.accept())
    await page.getByRole('button', { name: 'Supprimer cet objectif' }).click()
    await expect(page).toHaveURL('/objectives')
    await expect(page.getByText('Aucun objectif en cours.')).toBeVisible()
  })

  test('à 420 px : la liste, puis la fiche avec « Retour à la liste »', async ({ page }) => {
    await page.setViewportSize({ width: 420, height: 900 })
    await page.goto('/onboarding')
    await seedGoal(page, 1, 'Mobile', [{ title: 'Une étape', achieved: false }])
    await page.goto('/objectives')
    await page.locator('.what b', { hasText: 'Mobile' }).click()
    await expect(page.getByRole('link', { name: 'Retour à la liste' })).toBeVisible()
  })
})
