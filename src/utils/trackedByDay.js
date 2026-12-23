import { DONE } from './constants'
import { minutesToSeconds, secondsToMinutes } from './formatTime'
import { logicalDayString } from './rollover'
import { loadSettings } from './settings'

/** trackedTime split by day, keyed like history days: { 'Mon Oct 20 2026': seconds }.
 * Only knows time tracked since it exists — older trackedTime stays undated. */
// adds a change of trackedTime to today; a manual correction downwards takes it from today, never below 0
export function addTrackedToday(task, deltaSeconds, now, rolloverHour) {
   if (!deltaSeconds) return task
   const day = logicalDayString(new Date(now), rolloverHour)
   const trackedByDay = { ...(task.trackedByDay || {}) }
   trackedByDay[day] = Math.max((trackedByDay[day] || 0) + deltaSeconds, 0)
   return { ...task, trackedByDay }
}

/** Seconds worked before the given day. Undated time counts as that day's own. */
export function secondsBefore(task, day) {
   const start = new Date(day)
   const sum = Object.entries(task.trackedByDay || {}).reduce((total, [d, s]) => new Date(d) < start ? total + s : total, 0)
   return Math.min(sum, task.trackedTime || 0)
}

/** The task as it counts on one day: tracked = only that day, planned = what was left that morning.
 * A finished one has nothing left, its earlier days already count there. */
export function onDay(task, day) {
   const before = secondsBefore(task, day)
   if (before < 60) return task
   const left = task.list === DONE ? 0 : Math.max(minutesToSeconds(parseInt(task.time) || 0) - before, 0)
   return { ...task, trackedTime: task.trackedTime - before, time: task.time && Math.ceil(left / 60) }
}

/** onDay for a whole list: finished tasks on their finish day, the rest today. */
export function onTheirDay(tasks) {
   const { rolloverHour } = loadSettings()
   const dayOf = (date) => logicalDayString(new Date(date), rolloverHour)
   const today = dayOf(Date.now())
   return tasks.map(t => onDay(t, t.list === DONE && t.finishedTimestamp ? dayOf(t.finishedTimestamp) : today))
}

// planned minutes that aren't worked off yet
export const minutesOpen = (task) => Math.max((Number(task.time) || 0) - secondsToMinutes(task.trackedTime || 0), 0)
