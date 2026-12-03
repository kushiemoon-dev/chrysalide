import { test, expect, type Page } from '@playwright/test'
import { skipOnboarding, seedRecord } from './helpers'

const created = new Date('2024-01-01')
const day = (n: number) => {
  const d = new Date()
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() - n)
  return d
}

async function seedTeam(page: Page) {
  await page.goto('/onboarding')
  await seedRecord(page, 'practitioners', {
    id: 1,
    name: 'Dr Marie Curie',
    specialty: 'endocrinologist',
    location: '3 rue du Port, Caen',
    phone: '01 23 45 67 89',
    email: 'marie@curie.fr',
    lastUsed: created,
    usageCount: 3,
    createdAt: created,
  })
  await seedRecord(page, 'practitioners', {
    id: 2,
    name: 'Jean Dupont',
    specialty: 'psychologist',
    location: 'Cabinet des Lilas',
    lastUsed: created,
    usageCount: 1,
    createdAt: created,
  })
  await seedRecord(page, 'appointments', {
    id: 1,
    date: day(20),
    type: 'endocrinologist',
    practitionerId: 1,
    cost: 25,
    createdAt: created,
  })
  await seedRecord(page, 'appointments', {
    id: 2,
    date: day(-10),
    type: 'endocrinologist',
    practitionerId: 1,
    createdAt: created,
  })
}

test.describe('Praticiens', () => {
  test.beforeEach(async ({ page }) => {
    await skipOnboarding(page)
  })

  test('liste vide : invitation à ajouter', async ({ page }) => {
    await page.goto('/practitioners')
    await expect(page.getByText("Personne dans ton équipe pour l'instant.")).toBeVisible()
    await expect(page.getByRole('link', { name: 'Ajouter un·e praticien·ne' }).last()).toBeVisible()
  })

  test('créer par le panneau : la fiche s’ouvre et la personne est dans la liste', async ({
    page,
  }) => {
    await page.goto('/practitioners/new', { waitUntil: 'networkidle' })
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Nom complet *').fill('Dr. Praticien·ne E2E')
    await dialog.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page).toHaveURL(/\/practitioners\/\d+$/, { timeout: 15000 })
    await expect(page.getByRole('heading', { name: 'Dr. Praticien·ne E2E' })).toBeVisible()
    await expect(page.locator('.what b', { hasText: 'Dr. Praticien·ne E2E' })).toBeVisible()
  })

  test('sans nom : erreur sous le champ, focus dessus', async ({ page }) => {
    await page.goto('/practitioners/new', { waitUntil: 'networkidle' })
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(dialog.getByText('Donne un nom.')).toBeVisible()
    await expect(dialog.getByLabel('Nom complet *')).toBeFocused()
  })

  test('les bulles : initiales, et un clic ouvre la fiche', async ({ page }) => {
    await seedTeam(page)
    await page.goto('/practitioners')
    await expect(page.getByRole('link', { name: 'Dr Marie Curie' }).first()).toContainText('MC')
    await page.getByRole('link', { name: 'Jean Dupont' }).first().click()
    await expect(page).toHaveURL('/practitioners/2')
    await expect(page.getByRole('heading', { name: 'Jean Dupont' })).toBeVisible()
  })

  test('recherche et filtre par spécialité', async ({ page }) => {
    await seedTeam(page)
    await page.goto('/practitioners')
    await page.getByLabel('Chercher dans ton équipe').fill('lilas')
    await expect(page.locator('.what b', { hasText: 'Jean Dupont' })).toBeVisible()
    await expect(page.locator('.what b', { hasText: 'Dr Marie Curie' })).toHaveCount(0)
    await page.getByLabel('Chercher dans ton équipe').fill('')
    await page.getByRole('button', { name: 'Endocrinologue', exact: true }).click()
    await expect(page.locator('.what b', { hasText: 'Jean Dupont' })).toHaveCount(0)
    await expect(page.locator('.what b', { hasText: 'Dr Marie Curie' })).toBeVisible()
  })

  test('les bulles de l’équipe portent le nom de chaque personne', async ({ page }) => {
    await seedTeam(page)
    await page.goto('/practitioners')
    const bubbles = page.getByRole('list', { name: /Ton équipe/ })
    await expect(bubbles.getByText('Dr Marie Curie', { exact: true })).toBeVisible()
    await expect(bubbles.getByText('Jean Dupont', { exact: true })).toBeVisible()
  })

  test('/practitioners/[id] : rendez-vous ensemble, coordonnées', async ({ page }) => {
    await seedTeam(page)
    await page.evaluate(() => localStorage.setItem('chrysalide_cost_tracking_enabled', 'true'))
    await page.goto('/practitioners/1')
    await expect(page.getByText('Rendez-vous : 2')).toBeVisible()
    await expect(page.getByText(/^Dernier\s:/)).toBeVisible()
    await expect(page.getByText(/^Prochain\s:/)).toBeVisible()
    await expect(page.getByText('Reste à charge : 25,00 €')).toBeVisible()
    await expect(page.getByRole('link', { name: '01 23 45 67 89' })).toBeVisible()
  })

  test('« Copier la fiche » met le texte attendu dans le presse-papiers', async ({ browser }) => {
    const context = await browser.newContext({
      locale: 'fr',
      permissions: ['clipboard-read', 'clipboard-write'],
    })
    const page = await context.newPage()
    await skipOnboarding(page)
    await seedTeam(page)
    await page.goto('/practitioners/1')
    await page.getByRole('button', { name: 'Copier la fiche' }).click()
    await expect(page.getByText('Fiche copiée.')).toBeVisible()
    const text = await page.evaluate(() => navigator.clipboard.readText())
    expect(text).toBe(
      'Dr Marie Curie\nEndocrinologue\n01 23 45 67 89\n3 rue du Port, Caen\nmarie@curie.fr'
    )
    await context.close()
  })

  test('« Prendre rendez-vous » ouvre le panneau avec la personne choisie', async ({ page }) => {
    await seedTeam(page)
    await page.goto('/practitioners/1')
    await page.getByRole('link', { name: 'Prendre rendez-vous' }).click()
    await expect(page).toHaveURL(/\/appointments\/new\?practitioner=1/)
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByLabel('Médecin / Praticien·ne')).toHaveValue('Dr Marie Curie')
    await expect(dialog.getByLabel('Lieu')).toHaveValue('3 rue du Port, Caen')
  })

  test('la case « Accueil respectueux, je recommande » persiste', async ({ page }) => {
    await seedTeam(page)
    await page.goto('/practitioners/2')
    const toggle = page.getByRole('switch', { name: 'Accueil respectueux, je recommande' })
    await toggle.check()
    await page.reload()
    await expect(
      page.getByRole('switch', { name: 'Accueil respectueux, je recommande' })
    ).toBeChecked()
  })

  test('modifier puis supprimer', async ({ page }) => {
    await seedTeam(page)
    await page.goto('/practitioners/2/edit', { waitUntil: 'networkidle' })
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByLabel('Nom complet *')).toHaveValue('Jean Dupont')
    await dialog.getByLabel('Nom complet *').fill('Jean Durand')
    await dialog.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page).toHaveURL('/practitioners/2')
    await expect(page.getByRole('heading', { name: 'Jean Durand' })).toBeVisible()

    page.once('dialog', (d) => d.accept())
    await page.getByRole('button', { name: 'Supprimer' }).click()
    await expect(page).toHaveURL('/practitioners')
    await expect(page.locator('.what b', { hasText: 'Jean Durand' })).toHaveCount(0)
  })
})
