import { test, expect, type Page } from '@playwright/test'
import { skipOnboarding, seedRecord, setPreferenceRaw } from './helpers'

const created = new Date('2024-01-01')
const day = (n: number) => {
  const d = new Date()
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() - n)
  return d
}

// Tiny valid pictures, one per colour, so the comparator has something to show
const PIXEL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

async function seedEntries(page: Page, list: Record<string, unknown>[]) {
  await page.goto('/onboarding')
  let id = 1
  for (const e of list)
    await seedRecord(page, 'physicalProgress', { id: id++, createdAt: created, ...e })
}

const series = [
  { date: day(200), measurements: { weight: 70, waist: 80 }, photos: [PIXEL], notes: 'Début' },
  { date: day(80), measurements: { weight: 67, waist: 78 } },
  { date: day(10), measurements: { weight: 65, waist: 75 }, photos: [PIXEL] },
]

async function readEntries(page: Page) {
  return page.evaluate(
    () =>
      new Promise<Record<string, unknown>[]>((resolve, reject) => {
        const open = indexedDB.open('ChrysalideDB')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const req = open.result
            .transaction('physicalProgress')
            .objectStore('physicalProgress')
            .getAll()
          req.onsuccess = () => resolve(req.result)
        }
      })
  )
}

test.describe('Progression', () => {
  test.beforeEach(async ({ page }) => {
    await skipOnboarding(page)
  })

  test('base vide : invitation à ajouter un point d’étape', async ({ page }) => {
    await page.goto('/progress')
    await expect(page.getByText("Aucun point d'étape pour l'instant.")).toBeVisible()
    await expect(page.getByRole('link', { name: "Ajouter un point d'étape" }).last()).toBeVisible()
  })

  test('/progress/compare redirige', async ({ page }) => {
    await page.goto('/progress/compare')
    await expect(page).toHaveURL('/progress')
  })

  test('sur-titre : durée de traitement depuis la date de départ du profil', async ({ page }) => {
    await seedEntries(page, series)
    const start = new Date()
    start.setMonth(start.getMonth() - 21)
    await seedRecord(page, 'userProfile', {
      id: 1,
      transitionStartDate: start,
      createdAt: created,
      updatedAt: created,
    })
    await page.goto('/progress')
    await expect(page.getByText('1 an et 9 mois de traitement')).toBeVisible()
  })

  test('comparateur : le texte « pas de photo » reste du côté visible, à gauche du curseur', async ({
    page,
  }) => {
    await seedEntries(page, series)
    await page.goto('/progress', { waitUntil: 'networkidle' })
    await expect(page.getByText('Pas encore de photo.')).toBeVisible()
    const edges = await page.evaluate(() => {
      const flat = [...document.querySelectorAll('.flat')].find((e) =>
        e.textContent?.includes('Pas encore')
      )!
      const range = document.createRange()
      range.selectNodeContents(flat)
      return {
        textRight: range.getBoundingClientRect().right,
        handleLeft: document.querySelector('.handle')!.getBoundingClientRect().left,
      }
    })
    expect(edges.textRight).toBeLessThanOrEqual(edges.handleLeft + 1)
  })

  test('le comparateur : deux photos, poignée au clavier, périodes', async ({ page }) => {
    await seedEntries(page, series)
    await page.goto('/progress')
    await expect(page.getByText('Avant et après')).toBeVisible()
    const slider = page.getByRole('slider', { name: 'Faire glisser pour comparer' })
    await expect(slider).toHaveValue('50')
    await slider.focus()
    await page.keyboard.press('ArrowRight')
    await expect(slider).toHaveValue('51')
    await page.keyboard.press('End')
    await expect(slider).toHaveValue('100')

    await page.getByRole('button', { name: 'Depuis le début' }).click()
    await expect(page.locator('.deltas').getByText('-5 kg')).toBeVisible()
    await expect(page.getByText('Tes photos restent sur cet appareil.').first()).toBeVisible()
  })

  test('« Masquer les photos » cache les deux images', async ({ page }) => {
    await seedEntries(page, series)
    await page.goto('/progress')
    await page.getByRole('button', { name: 'Depuis le début' }).click()
    await expect(page.locator('.stage img')).toHaveCount(2)
    await page.getByRole('checkbox', { name: 'Masquer les photos' }).check()
    await expect(page.locator('.stage img')).toHaveCount(0)
    await expect(page.getByText('Photo masquée').first()).toBeVisible()
  })

  test('préférence « masquer les photos à l’ouverture » : photos masquées dès l’arrivée', async ({
    page,
  }) => {
    await seedEntries(page, series)
    await setPreferenceRaw(page, 'hidePhotosOnOpen', true)
    await page.goto('/progress')
    await page.getByRole('button', { name: 'Depuis le début' }).click()
    await expect(page.getByRole('checkbox', { name: 'Masquer les photos' })).toBeChecked()
    await expect(page.locator('.stage img')).toHaveCount(0)
    await expect(page.locator('.gallery img')).toHaveCount(0)
  })

  test('sans photo : un aplat neutre avec une invitation', async ({ page }) => {
    await seedEntries(page, [
      { date: day(60), measurements: { weight: 70 } },
      { date: day(5), measurements: { weight: 68 } },
    ])
    await page.goto('/progress')
    await expect(page.locator('.flat').first()).toHaveText('Pas encore de photo.')
    await expect(page.getByRole('link', { name: 'Ajouter une photo' })).toBeVisible()
  })

  test('une mesure : courbe, tableau, échelle resserrée écrite', async ({ page }) => {
    await seedEntries(page, series)
    await page.goto('/progress')
    await page.getByRole('link', { name: /^Poids/ }).click()
    await expect(page).toHaveURL(/measure=weight/)
    await expect(page.getByRole('slider', { name: 'Poids' })).toBeVisible()
    await expect(page.getByText(/Échelle resserrée/)).toBeVisible()
    await expect(page.getByText('Poids, toutes les valeurs')).toBeVisible()
  })

  test('galerie : toutes les photos, un clic ouvre le point', async ({ page }) => {
    await seedEntries(page, series)
    await page.goto('/progress')
    await expect(page.locator('.gallery img')).toHaveCount(2)
    await page.locator('.gallery a').first().click()
    await expect(page).toHaveURL(/\/progress\/\d+$/)
  })

  test('ajouter un point : une photo de 1200 px est rangée à 300 px de large', async ({ page }) => {
    await page.goto('/progress/new', { waitUntil: 'networkidle' })
    const base64 = await page.evaluate(() => {
      const c = document.createElement('canvas')
      c.width = 1200
      c.height = 800
      const ctx = c.getContext('2d')!
      ctx.fillStyle = '#5bcefa'
      ctx.fillRect(0, 0, 1200, 800)
      return c.toDataURL('image/png').split(',')[1]!
    })
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Ajouter des photos').setInputFiles({
      name: 'grande.png',
      mimeType: 'image/png',
      buffer: Buffer.from(base64, 'base64'),
    })
    await expect(dialog.locator('.thumbs img')).toHaveCount(1)
    await dialog.getByLabel(/^Poids/).fill('64.5')
    await dialog.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page).toHaveURL(/\/progress\/\d+$/, { timeout: 15000 })

    const [saved] = await readEntries(page)
    const width = await page.evaluate(
      (src) =>
        new Promise<number>((resolve) => {
          const img = new Image()
          img.onload = () => resolve(img.naturalWidth)
          img.src = src
        }),
      (saved!.photos as string[])[0]!
    )
    expect(width).toBe(300)
  })

  test('sans photo ni mesure ni note : erreur sous le formulaire', async ({ page }) => {
    await page.goto('/progress/new', { waitUntil: 'networkidle' })
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(
      dialog.getByText('Ajoute au moins une photo, une mesure ou une note.')
    ).toBeVisible()
  })

  test('modifier dans la fiche, puis supprimer', async ({ page }) => {
    await seedEntries(page, series)
    await page.goto('/progress/2')
    await expect(page.getByRole('heading', { name: /^Point du/ })).toBeVisible()
    await page.getByRole('button', { name: 'Modifier' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel(/^Poids/).fill('66')
    await dialog.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page).toHaveURL('/progress/2')
    await expect(page.getByText('66 kg')).toBeVisible()

    page.once('dialog', (d) => d.accept())
    await page.getByRole('button', { name: 'Supprimer ce point' }).click()
    await expect(page).toHaveURL('/progress')
    await expect.poll(async () => (await readEntries(page)).length).toBe(2)
  })

  test('module masqué : la page reste joignable par URL, absente du menu', async ({ page }) => {
    await seedEntries(page, series)
    await setPreferenceRaw(page, 'hiddenPages', ['progress'])
    await page.goto('/progress')
    await expect(page.getByRole('heading', { name: 'Progression', level: 1 })).toBeVisible()
    await expect(
      page.getByTestId('side-nav').getByRole('link', { name: 'Progression' })
    ).toHaveCount(0)
  })

  test('à 420 px : la liste, puis la mesure avec « Retour à la liste »', async ({ page }) => {
    await page.setViewportSize({ width: 420, height: 900 })
    await seedEntries(page, series)
    await page.goto('/progress')
    await page.getByRole('link', { name: /^Poids/ }).click()
    await expect(page.getByRole('link', { name: 'Retour à la liste' })).toBeVisible()
  })
})
