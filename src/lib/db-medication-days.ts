import { db } from './db-schema'
import { getMedicationReminderTimes, shouldTakeMedicationOnDate } from './notifications'
import type { Medication } from './types'

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)

async function logsOfDay(medicationId: number, day: Date) {
  return db.medicationLogs
    .where('medicationId')
    .equals(medicationId)
    .filter((l) => {
      const t = new Date(l.timestamp)
      return t >= startOfDay(day) && t < endOfDay(day)
    })
    .toArray()
}

/** Mark one dose of a past or present day taken or not. Never touches the stock. */
export async function setDoseTaken(
  med: Medication,
  day: Date,
  time: string,
  doseIndex: number,
  taken: boolean
): Promise<void> {
  if (med.id === undefined) throw new Error('Medication has no id')
  const existing = (await logsOfDay(med.id, day)).find((l) => l.scheduledTime === time)
  if (existing?.id !== undefined) {
    await db.medicationLogs.update(existing.id, taken ? { taken, stockUntouched: true } : { taken })
    return
  }
  await db.medicationLogs.add({
    medicationId: med.id,
    timestamp: day,
    taken,
    scheduledTime: time,
    doseIndex,
    ...(taken ? { stockUntouched: true } : {}),
  })
}

/** Mark every due dose of the month taken, up to `today`. Returns how many doses changed. */
export async function validateMonth(
  med: Medication,
  month: Date,
  today: Date = new Date()
): Promise<number> {
  if (med.id === undefined || !med.isActive) return 0
  const times = getMedicationReminderTimes(med)
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  let changed = 0

  for (let d = 1; d <= last; d++) {
    const day = new Date(month.getFullYear(), month.getMonth(), d)
    if (day > today) break
    if (!shouldTakeMedicationOnDate(med, day)) continue
    const existing = await logsOfDay(med.id, day)
    for (const [index, time] of times.entries()) {
      const log = existing.find((l) => l.scheduledTime === time)
      if (log?.taken) continue
      await setDoseTaken(med, day, time, index, true)
      changed++
    }
  }
  return changed
}
