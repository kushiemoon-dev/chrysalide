import { test, expect } from '@playwright/test'
import { skipOnboarding, seedRecord } from './helpers'

test.describe('Ressources et FAQ', () => {
  test.beforeEach(async ({ page }) => {
    await skipOnboarding(page)
  })

  test('/resources/faq redirige vers /resources', async ({ page }) => {
    await page.goto('/resources/faq')
    await expect(page).toHaveURL('/resources')
  })

  test('la page montre les ressources, la FAQ, l’avertissement et le 3114', async ({ page }) => {
    await page.goto('/resources', { waitUntil: 'networkidle' })
    await expect(page.getByRole('heading', { name: 'Ressources', level: 1 })).toBeVisible()
    await expect(page.getByRole('link', { name: /Administrans/ })).toBeVisible()
    await expect(page.getByText('Mes données sont-elles sécurisées ?')).toBeVisible()
    await expect(page.getByText(/ne peut garantir l'exactitude/)).toBeVisible()
    await expect(page.getByText(/Besoin de parler à quelqu'un, tout de suite/)).toBeVisible()
    await expect(page.getByRole('link', { name: 'Appeler le 3114' })).toHaveAttribute(
      'href',
      'tel:3114'
    )
  })

  test('la FAQ est en <details> natifs', async ({ page }) => {
    await page.goto('/resources', { waitUntil: 'networkidle' })
    const first = page.locator('details').first()
    await expect(first).not.toHaveAttribute('open', '')
    await first.locator('summary').click()
    await expect(first).toHaveAttribute('open', '')
  })

  test('la recherche filtre ressources et FAQ, « prénom » trouve Administrans', async ({
    page,
  }) => {
    await page.goto('/resources', { waitUntil: 'networkidle' })
    const search = page.getByLabel('Chercher dans les ressources et la FAQ')
    await search.fill('prenom')
    await expect(page.getByRole('link', { name: /Administrans/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /Partagenre/ })).toHaveCount(0)

    await search.fill('sauvegarde')
    await expect(page.getByText('Aucune ressource trouvée')).toBeVisible()
    await expect(page.locator('details')).not.toHaveCount(0)

    await search.fill('zzzqqq')
    await expect(page.getByText('Aucune question ne correspond.')).toBeVisible()
  })

  test('les pastilles filtrent par thème', async ({ page }) => {
    await page.goto('/resources', { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: 'Légal & Administratif' }).click()
    await expect(page.getByRole('link', { name: /Administrans/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /Partagenre/ })).toHaveCount(0)
  })

  test('« Garder » épingle dans « Ce que tu as gardé » et survit au rechargement', async ({
    page,
  }) => {
    await page.goto('/resources', { waitUntil: 'networkidle' })
    await expect(page.getByText("Rien de gardé pour l'instant.")).toBeVisible()
    await page.getByRole('button', { name: 'Garder Partagenre' }).click()
    await expect(page.getByText("Rien de gardé pour l'instant.")).toHaveCount(0)
    await page.reload()
    await expect(page.getByRole('button', { name: 'Retirer Partagenre' })).toHaveCount(2)
    await page.getByRole('button', { name: 'Retirer Partagenre' }).first().click()
    await expect(page.getByText("Rien de gardé pour l'instant.")).toBeVisible()
  })

  test('« Selon où tu en es » suit les objectifs', async ({ page }) => {
    await page.goto('/onboarding')
    await seedRecord(page, 'objectives', {
      id: 1,
      title: 'Prénom',
      category: 'administrative',
      status: 'in_progress',
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    await page.goto('/resources', { waitUntil: 'networkidle' })
    const aside = page.getByRole('heading', { name: 'Selon où tu en es' }).locator('..')
    await expect(aside.getByRole('link', { name: /Administrans/ })).toBeVisible()
  })

  test('mention « en anglais » sur les sites concernés', async ({ page }) => {
    await page.goto('/resources', { waitUntil: 'networkidle' })
    await expect(page.getByText('En anglais').first()).toBeVisible()
  })

  test('deux colonnes au-dessus de 1100 px, une seule en dessous', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/resources', { waitUntil: 'networkidle' })
    const urgent = page.getByText("Besoin de parler à quelqu'un, tout de suite")
    const search = page.getByLabel('Chercher dans les ressources et la FAQ')
    const wide = { u: await urgent.boundingBox(), s: await search.boundingBox() }
    expect(wide.u!.x).toBeGreaterThan(wide.s!.x + wide.s!.width - 40)
    await page.setViewportSize({ width: 1000, height: 900 })
    const narrow = { u: await urgent.boundingBox(), s: await search.boundingBox() }
    expect(Math.abs(narrow.u!.x - narrow.s!.x)).toBeLessThan(60)
  })
})
