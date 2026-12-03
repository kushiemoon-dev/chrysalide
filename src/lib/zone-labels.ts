import { i18n } from './i18n.svelte'
import {
  GEL_APPLICATION_ZONES,
  PATCH_APPLICATION_ZONES,
  INJECTION_APPLICATION_ZONES,
} from './constants'
import type { ApplicationZone } from './types'

/** Localised name of an application zone (gel, patch or injection). */
export function zoneLabel(zone: ApplicationZone): string {
  if (zone in GEL_APPLICATION_ZONES) return i18n.t(`medications.gelZones.${zone}`)
  if (zone in PATCH_APPLICATION_ZONES) return i18n.t(`medications.patchZones.${zone}`)
  if (zone in INJECTION_APPLICATION_ZONES) return i18n.t(`medications.injectionZones.${zone}`)
  return zone
}
