import { shouldTakeMedicationOnDate, getMedicationReminderTimes } from '../notifications'
import { isSchedulable } from '../db-medications'
import {
  GEL_APPLICATION_ZONES,
  INJECTION_APPLICATION_ZONES,
  INJECTION_APPLICATION_ZONE_ORDER,
  PATCH_APPLICATION_ZONES,
  PATCH_APPLICATION_ZONE_ORDER,
} from '../constants'
import type { AdministrationMethod, ApplicationZone, Medication, MedicationLog } from '../types'

export interface DoseSlot {
  medicationId: number
  time?: string
  doseIndex?: number
  logId?: number
  takenAt?: Date
}

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate()

function slotsForMedication(med: Medication, logs: MedicationLog[], day: Date): DoseSlot[] {
  if (med.id === undefined || !med.isActive || !isSchedulable(med)) return []
  if (!shouldTakeMedicationOnDate(med, day)) return []

  const times = getMedicationReminderTimes(med)
  const taken = logs
    .filter((l) => l.medicationId === med.id && l.taken && sameDay(new Date(l.timestamp), day))
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())

  const byIndex = new Map<number, MedicationLog>()
  const loose: MedicationLog[] = []
  for (const log of taken) {
    if (log.doseIndex !== undefined && log.doseIndex < times.length && !byIndex.has(log.doseIndex))
      byIndex.set(log.doseIndex, log)
    else loose.push(log)
  }

  return times.map((time, doseIndex) => {
    const log = byIndex.get(doseIndex) ?? loose.shift()
    return {
      medicationId: med.id as number,
      time,
      doseIndex,
      ...(log ? { logId: log.id, takenAt: new Date(log.timestamp) } : {}),
    }
  })
}

/** Every dose due on a day, taken or not. Drafts and inactive treatments are left out. */
export function dosesForDay(meds: Medication[], logs: MedicationLog[], day: Date): DoseSlot[] {
  return meds
    .flatMap((med) => slotsForMedication(med, logs, day))
    .sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''))
}

/** Seven days, Monday first, around `today`. */
export function weekStrip(
  meds: Medication[],
  logs: MedicationLog[],
  today: Date
): { date: Date; done: number; due: number; isToday: boolean }[] {
  const offset = (today.getDay() + 6) % 7
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset + i)
    const slots = dosesForDay(meds, logs, date)
    return {
      date,
      done: slots.filter((s) => s.takenAt).length,
      due: slots.length,
      isToday: sameDay(date, today),
    }
  })
}

export function statusSentence(slots: DoseSlot[]): { key: string; params: Record<string, number> } {
  const total = slots.length
  const done = slots.filter((s) => s.takenAt).length
  if (total === 0) return { key: 'today.status.none', params: {} }
  if (done === total) return { key: 'today.status.allDone', params: {} }
  return { key: 'today.status.some', params: { done, total } }
}

export function zonesFor(
  method: AdministrationMethod
): { order: ApplicationZone[]; labels: Record<string, string> } | null {
  if (method === 'gel')
    return {
      order: Object.keys(GEL_APPLICATION_ZONES) as ApplicationZone[],
      labels: GEL_APPLICATION_ZONES,
    }
  if (method === 'patch')
    return { order: PATCH_APPLICATION_ZONE_ORDER, labels: PATCH_APPLICATION_ZONES }
  if (method === 'injection')
    return { order: INJECTION_APPLICATION_ZONE_ORDER, labels: INJECTION_APPLICATION_ZONES }
  return null
}
