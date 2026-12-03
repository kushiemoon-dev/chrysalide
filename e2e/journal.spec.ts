import { test, expect, type Page } from '@playwright/test'
import { skipOnboarding, seedRecord } from './helpers'

const day = (n: number) => {
  const d = new Date()
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() - n)
  return d
}

async function seedEntries(page: Page, list: Record<string, unknown>[]) {
  await page.goto('/onboarding')
  let id = 1
  for (const e of list)
    await seedRecord(page, 'journalEntries', {
      id: id++,
      tags: [],
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
      ...e,
    })
}

async function readEntries(page: Page) {
  return page.evaluate(
    () =>
      new Promise<Record<string, unknown>[]>((resolve, reject) => {
        const open = indexedDB.open('ChrysalideDB')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const req = open.result
            .transaction('journalEntries')
            .objectStore('journalEntries')
            .getAll()
          req.onsuccess = () => resolve(req.result)
        }
      })
  )
}

test.describe('Journal', () => {
  test.beforeEach(async ({ page }) => {
    await skipOnboarding(page)
  })

  test('base vide : invitation à choisir une humeur', async ({ page }) => {
    await page.goto('/journal')
    await expect(page.getByText("Rien d'écrit pour l'instant.")).toBeVisible()
    await expect(page.getByLabel('Ton entrée du jour')).toHaveCount(0)
  })

  test('choisir une humeur déplie le reste', async ({ page }) => {
    await page.goto('/journal', { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: 'Bien', exact: true }).click()
    await expect(page.getByLabel('Ton entrée du jour')).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Garder cette entrée', exact: true })
    ).toBeVisible()
  })

  test('une humeur seule suffit et s’affiche dans le fil, sans doublon le même jour', async ({
    page,
  }) => {
    await page.goto('/journal', { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: 'Bien', exact: true }).click()
    await page.getByRole('button', { name: 'Garder cette entrée', exact: true }).click()
    await expect(page.getByText('Humeur : Bien')).toBeVisible()

    await page.getByRole('button', { name: 'Très bien' }).click()
    await page.getByRole('button', { name: 'Garder cette entrée', exact: true }).click()
    await expect(page.getByText('Humeur : Très bien')).toBeVisible()
    await expect.poll(async () => (await readEntries(page)).length).toBe(1)
  })

  test('écrire, régler énergie et sommeil, mots-clés, effets, hors des exports', async ({
    page,
  }) => {
    await page.goto('/journal', { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: 'Neutre' }).click()
    await page.getByLabel('Ton entrée du jour').fill('Journée calme')
    await page.getByRole('button', { name: 'Énergie : 4 sur 5' }).click()
    await page.getByRole('button', { name: 'Sommeil de la nuit : 2 sur 5' }).click()
    await page.getByPlaceholder('Ajouter des tags...').fill('amis')
    await page.getByPlaceholder('Ajouter des tags...').press('Enter')
    await page.getByLabel('Ce que tu as remarqué').fill('fatigue, nausées')
    await page.getByRole('switch', { name: 'Garder cette entrée hors des exports' }).check()
    await page.getByRole('button', { name: 'Garder cette entrée', exact: true }).click()
    await expect(page.getByText('Journée calme')).toBeVisible()

    const [saved] = await readEntries(page)
    expect(saved).toMatchObject({
      content: 'Journée calme',
      mood: 3,
      energyLevel: 4,
      sleepQuality: 2,
      tags: ['amis'],
      sideEffects: ['fatigue', 'nausées'],
      isPrivate: true,
    })
  })

  test('recherche et filtre par mot-clé', async ({ page }) => {
    await seedEntries(page, [
      { date: day(1), content: 'Rendez-vous avec la thérapeute', tags: ['sortie'], mood: 4 },
      { date: day(2), content: 'Soirée chez des amis', tags: ['amis'], mood: 5 },
    ])
    await page.goto('/journal')
    await expect(page.getByText('Soirée chez des amis')).toBeVisible()

    await page.getByLabel('Chercher dans le journal').fill('thérapeute')
    await expect(page.getByText('Soirée chez des amis')).toHaveCount(0)
    await expect(page.getByText('Rendez-vous avec la thérapeute')).toBeVisible()

    await page.getByLabel('Chercher dans le journal').fill('')
    await page.getByRole('button', { name: 'amis', exact: true }).click()
    await expect(page.getByText('Rendez-vous avec la thérapeute')).toHaveCount(0)
    await expect(page.getByText('Soirée chez des amis')).toBeVisible()
  })

  test('modifier une entrée depuis le fil, puis la supprimer', async ({ page }) => {
    await seedEntries(page, [{ date: day(1), content: 'Avant', mood: 3 }])
    await page.goto('/journal')
    await page.getByRole('link', { name: 'Modifier' }).click()
    await expect(page).toHaveURL('/journal/1')
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Ton entrée du jour').fill('Après')
    await dialog.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page).toHaveURL('/journal')
    await expect(page.getByText('Après')).toBeVisible()

    await page.getByRole('link', { name: 'Modifier' }).click()
    page.once('dialog', (d) => d.accept())
    await page.getByRole('dialog').getByRole('button', { name: 'Supprimer' }).click()
    await expect(page).toHaveURL('/journal')
    await expect(page.getByText("Rien d'écrit pour l'instant.")).toBeVisible()
  })

  test('la courbe d’humeur apparaît avec au moins deux jours, et « Il y a un an »', async ({
    page,
  }) => {
    const lastYear = new Date()
    lastYear.setFullYear(lastYear.getFullYear() - 1)
    await seedEntries(page, [
      { date: day(1), content: 'Hier', mood: 3 },
      { date: day(3), content: 'Avant-hier', mood: 5 },
      { date: lastYear, content: 'Trois mois de traitement', mood: 4 },
      { date: lastYear, content: 'Entrée privée', mood: 4, isPrivate: true },
    ])
    await page.goto('/journal')
    await expect(page.getByText('Humeur par jour')).toBeVisible()
    await expect(page.getByText(/Il y a un an, le/)).toBeVisible()
    await expect(page.locator('.quote')).toHaveText('« Trois mois de traitement »')
  })

  test('sous 1100 px : une seule colonne', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 900 })
    await page.goto('/journal')
    const composer = page.getByRole('heading', { name: 'Comment tu te sens ?' })
    const chart = page.getByText('Ton humeur, 30 derniers jours')
    const a = await composer.boundingBox()
    const b = await chart.boundingBox()
    expect(b!.y).toBeGreaterThan(a!.y)
    expect(Math.abs(b!.x - a!.x)).toBeLessThan(40)
  })
})
