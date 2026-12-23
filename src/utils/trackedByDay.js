import { secondsToMinutes } from './formatTime'
import { logicalDayString } from './rollover'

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

export const secondsOn = (task, day) => task.trackedByDay?.[day] || 0

/** Seconds worked before the given day. Undated time counts as that day's own. */
export function secondsBefore(task, day) {
   const start = new Date(day)
   const sum = Object.entries(task.trackedByDay || {}).reduce((total, [d, s]) => new Date(d) < start ? total + s : total, 0)
   return Math.min(sum, task.trackedTime || 0)
}

// planned minutes that aren't worked off yet
export const minutesOpen = (task) => Math.max((Number(task.time) || 0) - secondsToMinutes(task.trackedTime || 0), 0)
