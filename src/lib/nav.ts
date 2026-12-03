/**
 * Navigation model: what the side menu and the phone "All" sheet list,
 * and the first-run guard.
 */

import { db } from './db-schema'
import type { PageKey } from './db-preferences'

export interface NavItem {
  key: PageKey | 'today' | 'settings'
  href: string
  labelKey: string
}

export interface NavGroup {
  titleKey: string | null
  items: NavItem[]
}

const item = (key: NavItem['key'], href: string): NavItem => ({
  key,
  href,
  labelKey: `nav.${key}`,
})

const TODAY = item('today', '/')

export const SETTINGS_ITEM = item('settings', '/settings')

/** Menu order from the spec (section 6). There is no Surgery entry in release 1. */
export const NAV_GROUPS: NavGroup[] = [
  { titleKey: null, items: [TODAY] },
  {
    titleKey: 'nav.group.daily',
    items: [item('medications', '/medications'), item('journal', '/journal')],
  },
  {
    titleKey: 'nav.group.health',
    items: [
      item('bloodtests', '/bloodtests'),
      item('appointments', '/appointments'),
      item('practitioners', '/practitioners'),
    ],
  },
  {
    titleKey: 'nav.group.path',
    items: [
      item('objectives', '/objectives'),
      item('progress', '/progress'),
      item('resources', '/resources'),
    ],
  },
]

/** The three fixed phone tabs. "All" is rendered separately. */
export const PHONE_TABS: NavItem[] = [
  TODAY,
  item('medications', '/medications'),
  item('appointments', '/appointments'),
]

/** Drop hidden pages, then groups left with no page. */
export function visibleGroups(hidden: PageKey[]): NavGroup[] {
  return NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((entry) => !hidden.includes(entry.key as PageKey)),
  })).filter((group) => group.items.length > 0)
}

export function isActive(href: string, pathname: string): boolean {
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

/**
 * First run only: an existing v2 account has data but never finished the
 * onboarding, and must land on Today, not on the first steps.
 */
export function shouldRedirectToOnboarding(
  pathname: string,
  complete: boolean,
  hasData: boolean
): boolean {
  if (complete || hasData) return false
  return !pathname.startsWith('/onboarding')
}

/** At least one record in a user-data table (profile and preferences do not count). */
export async function hasAnyData(): Promise<boolean> {
  const counts = await Promise.all([
    db.medications.count(),
    db.medicationLogs.count(),
    db.bloodTests.count(),
    db.physicalProgress.count(),
    db.appointments.count(),
    db.journalEntries.count(),
    db.objectives.count(),
    db.milestones.count(),
    db.treatmentChanges.count(),
    db.practitioners.count(),
  ])
  return counts.some((n) => n > 0)
}
