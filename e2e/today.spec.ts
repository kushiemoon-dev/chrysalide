import { test, expect, type Page } from '@playwright/test'
import { skipOnboarding, seedRecord } from './helpers'

const now = new Date()
const daysAgo = (n: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - n, 9)

const pill = {
  name: 'Estradiol cachet',
  type: 'estrogen',
  dosage: 2,
  unit: 'mg',
  frequency: '1x/jour',
  method: 'pill',
  stock: 10,
  stockUnit: 'cachets',
  startDate: daysAgo(30),
  isActive: true,
  createdAt: daysAgo(30),
  updatedAt: daysAgo(30),
}

const gel = {
  ...pill,
  name: 'Estradiol gel',
  method: 'gel',
  unit: 'pressions',
  stock: undefined,
}

async function readStore<T>(page: Page, store: string): Promise<T[]> {
  return page.evaluate(
    (name) =>
      new Promise<T[]>((resolve, reject) => {
        const open = indexedDB.open('ChrysalideDB')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const req = open.result.transaction(name, 'readonly').objectStore(name).getAll()
          req.onsuccess = () => resolve(req.result as T[])
        }
      }),
    store
  )
}

test.describe('Aujourd’hui', () => {
  test.beforeEach(async ({ page }) => {
    await skipOnboarding(page)
    await page.goto('/onboarding')
  })

  test('base vide : invitation à ajouter un traitement', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText('Ajoute ton premier traitement')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Ajouter un traitement' })).toBeVisible()
    await expect(page.getByText('Aucun rendez-vous à venir')).toBeVisible()
  })

  test('« C’est fait » puis « Annuler » rendent la prise et le stock', async ({ page }) => {
    await seedRecord(page, 'medications', pill)
    await page.goto('/')
    await page.getByRole('button', { name: "C'est fait" }).click()
    await expect(page.getByText(/Fait à \d{2}:\d{2}/)).toBeVisible()
    expect((await readStore<{ stock: number }>(page, 'medications'))[0]?.stock).toBe(9)

    await page.getByRole('button', { name: 'Annuler' }).click()
    await expect(page.getByRole('button', { name: "C'est fait" })).toBeVisible()
    expect((await readStore<{ stock: number }>(page, 'medications'))[0]?.stock).toBe(10)
    expect(await readStore(page, 'medicationLogs')).toHaveLength(0)
  })

  test('un gel ouvre le choix de zone avec la zone suivante cochée', async ({ page }) => {
    await seedRecord(page, 'medications', { ...gel, id: 1 })
    await seedRecord(page, 'medicationLogs', {
      medicationId: 1,
      taken: true,
      timestamp: daysAgo(1),
      applicationZone: 'forearm_left',
    })
    await page.goto('/')
    await page.getByRole('button', { name: "C'est fait" }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByText("Où tu l'as appliqué\u00a0?")).toBeVisible()
    await expect(dialog.getByRole('radio', { name: 'Avant-bras droit' })).toBeChecked()
    await dialog.getByRole('button', { name: 'Enregistrer la prise' }).click()
    await expect(page.getByText(/Fait à \d{2}:\d{2}/)).toBeVisible()
    const logs = await readStore<{ applicationZone?: string; timestamp: Date }>(
      page,
      'medicationLogs'
    )
    expect(logs.some((l) => l.applicationZone === 'forearm_right')).toBe(true)
  })

  test('une humeur crée l’entrée du jour, une seconde la modifie sans doublon', async ({
    page,
  }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Bien', exact: true }).click()
    await expect(page.getByText('Humeur notée.')).toBeVisible()
    await page.getByRole('button', { name: 'Très bien' }).click()
    await expect(async () => {
      const entries = await readStore<{ mood: number }>(page, 'journalEntries')
      expect(entries).toHaveLength(1)
      expect(entries[0]?.mood).toBe(5)
    }).toPass()
  })

  test('une entrée privée n’apparaît jamais', async ({ page }) => {
    await seedRecord(page, 'journalEntries', {
      date: now,
      content: 'Contenu strictement privé',
      isPrivate: true,
      tags: [],
      createdAt: now,
      updatedAt: now,
    })
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByText('Contenu strictement privé')).toHaveCount(0)
  })

  test('sans parcours : pas de cible sur le bilan ; avec parcours : lecture', async ({ page }) => {
    await seedRecord(page, 'bloodTests', {
      date: daysAgo(5),
      results: [{ marker: 'estradiol', value: 142, unit: 'pg/mL' }],
      createdAt: daysAgo(5),
    })
    await page.goto('/')
    await expect(page.getByText('Dernière prise de sang')).toBeVisible()
    await expect(page.getByText(/Valeurs notées/)).toBeVisible()
    await expect(page.getByText(/Dans ta cible|Au-dessus de ta cible|Sous ta cible/)).toHaveCount(0)
    await expect(page.getByText(/Cible\s*:/)).toHaveCount(0)

    await seedRecord(page, 'userProfile', {
      id: 1,
      targetGender: 'feminizing',
      createdAt: now,
      updatedAt: now,
    })
    await page.reload()
    await expect(page.getByText(/Dans ta cible|Au-dessus de ta cible|Sous ta cible/)).toBeVisible()
    await expect(page.locator('p.big')).toContainText('142 pg/mL')
  })
})
