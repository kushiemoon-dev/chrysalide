import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import fr from '../messages/fr.json'
import { db } from './db-schema'
import { addMedication } from './db-medications'
import {
  NAV_GROUPS,
  PHONE_TABS,
  visibleGroups,
  isActive,
  shouldRedirectToOnboarding,
  hasAnyData,
} from './nav'

const titles = (groups: ReturnType<typeof visibleGroups>) =>
  groups.map((g) => g.titleKey).filter((t) => t !== null)

describe('visibleGroups', () => {
  it('rend Quotidien, Santé et Parcours dans cet ordre, sans Chirurgie', () => {
    const groups = visibleGroups([])
    expect(titles(groups)).toEqual(['nav.group.daily', 'nav.group.health', 'nav.group.path'])
    const keys = groups.flatMap((g) => g.items.map((i) => i.key as string))
    expect(keys).not.toContain('surgery')
    expect(NAV_GROUPS.flatMap((g) => g.items.map((i) => i.href))).not.toContain('/surgery')
  })

  it('retire un groupe dont toutes les pages sont masquées', () => {
    const groups = visibleGroups(['medications', 'journal'])
    expect(titles(groups)).toEqual(['nav.group.health', 'nav.group.path'])
  })

  it('retire une page masquée sans toucher aux autres', () => {
    const hrefs = visibleGroups(['progress']).flatMap((g) => g.items.map((i) => i.href))
    expect(hrefs).not.toContain('/progress')
    expect(hrefs).toContain('/objectives')
  })

  it("garde Aujourd'hui même si tout le reste est masqué", () => {
    const all = [
      'medications',
      'journal',
      'bloodtests',
      'appointments',
      'practitioners',
      'objectives',
      'progress',
      'resources',
    ] as const
    const hrefs = visibleGroups([...all]).flatMap((g) => g.items.map((i) => i.href))
    expect(hrefs).toEqual(['/'])
  })
})

describe('PHONE_TABS', () => {
  it("compte Aujourd'hui, Traitements et Rendez-vous", () => {
    expect(PHONE_TABS.map((t) => t.href)).toEqual(['/', '/medications', '/appointments'])
  })
})

describe('isActive', () => {
  it("n'active pas l'accueil sur une autre page", () => {
    expect(isActive('/', '/medications')).toBe(false)
    expect(isActive('/', '/')).toBe(true)
  })

  it('active une entrée sur ses sous-pages', () => {
    expect(isActive('/medications', '/medications/3')).toBe(true)
    expect(isActive('/medications', '/medications')).toBe(true)
  })

  it("n'active pas une entrée dont le chemin n'est qu'un préfixe de texte", () => {
    expect(isActive('/medications', '/medications-old')).toBe(false)
  })
})

describe('shouldRedirectToOnboarding', () => {
  it('redirige un premier lancement sans données', () => {
    expect(shouldRedirectToOnboarding('/', false, false)).toBe(true)
  })

  it('ne redirige pas un compte qui a déjà des données', () => {
    expect(shouldRedirectToOnboarding('/', false, true)).toBe(false)
  })

  it('ne redirige pas depuis les premiers pas', () => {
    expect(shouldRedirectToOnboarding('/onboarding', false, false)).toBe(false)
  })

  it("ne redirige pas quand l'onboarding est fini", () => {
    expect(shouldRedirectToOnboarding('/', true, false)).toBe(false)
  })
})

describe('hasAnyData', () => {
  beforeEach(async () => {
    await Promise.all(db.tables.map((t) => t.clear()))
  })

  it('est faux sur une base vide', async () => {
    expect(await hasAnyData()).toBe(false)
  })

  it("ignore le profil et les préférences, qui n'existent pas sans saisie", async () => {
    await db.userProfile.add({ pronouns: 'elle', createdAt: new Date(), updatedAt: new Date() })
    await db.preferences.put({ key: 'hiddenPages', value: [] })
    expect(await hasAnyData()).toBe(false)
  })

  it('est vrai après un médicament', async () => {
    await addMedication({
      name: 'Estradiol',
      type: 'estrogen',
      dosage: 2,
      unit: 'mg',
      frequency: '1x/jour',
      method: 'pill',
      startDate: new Date(),
      isActive: true,
    })
    expect(await hasAnyData()).toBe(true)
  })
})

describe('libellés', () => {
  it('chaque entrée du menu a son libellé en français', () => {
    const labels = NAV_GROUPS.flatMap((g) => g.items.map((i) => i.labelKey))
    const nav = fr.nav as Record<string, unknown>
    for (const key of labels) expect(typeof nav[key.replace('nav.', '')], key).toBe('string')
  })
})
