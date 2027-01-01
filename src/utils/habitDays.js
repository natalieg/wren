import { addDays, logicalDayKey, weekdayOf } from './rollover'
import { nextDueDay, WEEKDAYS } from './recurring'
import { DONE } from './constants'

// '2026-12-09' → 'We 09.12.'
export function dayTitle(day) {
   const [, month, date] = day.split('-')
   const name = WEEKDAYS.find(w => w.day === weekdayOf(day)).name
   return `${name} ${date}.${month}.`
}

/** History entry for a habit ticked afterwards: no tracked time, finished at noon of that day.
 * resetCount = the postponed count this tick set to zero, unticking brings it back. */
export function backfillEntry(task, day, id, resetCount) {
   return {
      id, label: task.label, time: task.time, list: DONE, trackedTime: 0,
      recurring: { ...task.recurring },
      finishedTimestamp: new Date(`${day}T12:00:00`).toISOString(),
      backfilled: true,
      ...(resetCount ? { resetCount } : {}),
   }
}

/** History entries of one habit on one logical day. */
export function habitEntriesOn(history, habitId, day, rolloverHour) {
   return history.flatMap(entry => entry.tasks ?? []).filter(t =>
      t.recurring?.id === habitId && t.finishedTimestamp &&
      logicalDayKey(new Date(t.finishedTimestamp), rolloverHour) === day)
}

/** Map habitId → Set of logical days ('YYYY-MM-DD') it was finished on, read from history. */
export function doneDaysByHabit(history, rolloverHour) {
   const byHabit = new Map()
   for (const entry of history) {
      for (const task of entry.tasks ?? []) {
         const habitId = task.recurring?.id
         if (!habitId || !task.finishedTimestamp) continue
         if (!byHabit.has(habitId)) byHabit.set(habitId, new Set())
         byHabit.get(habitId).add(logicalDayKey(new Date(task.finishedTimestamp), rolloverHour))
      }
   }
   return byHabit
}

const inPause = (day, pauses) => pauses.some(p => day >= p.from && (!p.to || day < p.to))

/** Last `length` days up to today, each done / postponed ("Not today") / missed / rest (not due or paused) / open (today, due). */
export function habitStrip(doneDays, rhythm, today, { length = 7, startDate, pauses = [], postponedDays = [] } = {}) {
   const sortedDone = [...doneDays].sort()
   return Array.from({ length }, (_, i) => {
      const day = addDays(today, i - length + 1)
      const isToday = day === today
      if (doneDays.has(day)) return { day, isToday, state: 'done' }
      if (postponedDays.includes(day)) return { day, isToday, state: 'postponed' }
      const due = !inPause(day, pauses) && isDue(rhythm, day, sortedDone, startDate)
      return { day, isToday, state: due ? (isToday ? 'open' : 'missed') : 'rest' }
   })
}

function isDue(rhythm, day, sortedDone, startDate) {
   // before the first record we don't know the habit existed
   const firstKnown = [sortedDone[0], startDate].filter(Boolean).sort()[0]
   if (!firstKnown || day < firstKnown) return false
   if (rhythm.type === 'weekdays' && rhythm.days?.length) return rhythm.days.includes(weekdayOf(day))
   const lastDone = sortedDone.findLast(d => d < day)
   return !lastDone || day >= nextDueDay(rhythm, lastDone)
}
