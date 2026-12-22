import { BACKLOG, NEXTUP, NEXTWEEK, SOMEDAY } from './constants'
import { addDays, weekdayOf } from './rollover'
import { isRecurring } from './recurring'

export const WEEK_IN_DAYS = 'days'
export const WEEK_FROM_MONDAY = 'monday'

// the day a Next Week task comes back: in 7 days, or next Monday (at least 2 days out,
// so something parked on a Sunday doesn't return the very next morning)
export function softDateFrom(today, mode = WEEK_IN_DAYS) {
   if (mode !== WEEK_FROM_MONDAY) return addDays(today, 7)
   let ahead = (8 - weekdayOf(today)) % 7 || 7
   if (ahead < 2) ahead += 7
   return addDays(today, ahead)
}

const bucketOf = (t) => t.backlog?.bucket ?? NEXTUP
// a soft date only lives on undated Next Week tasks, habits keep their own rhythm
const wantsSoft = (t) => t.list === BACKLOG && bucketOf(t) === NEXTWEEK && !t.backlog?.activationDate && !isRecurring(t)

/** Gives undated Next Week tasks a soft date and takes it from everything else.
 * Returns the same array when nothing changes, so it can run on every list update. */
export function withSoftDates(taskList, today, mode) {
   let changed = false
   const next = taskList.map(t => {
      const soft = t.backlog?.softDate ?? null
      if (wantsSoft(t) && !soft) {
         changed = true
         return { ...t, backlog: { ...t.backlog, softDate: softDateFrom(today, mode) } }
      }
      if (!wantsSoft(t) && soft) {
         changed = true
         return { ...t, backlog: { ...t.backlog, softDate: null } }
      }
      return t
   })
   return changed ? next : taskList
}

const RANK = { [NEXTUP]: 0, [NEXTWEEK]: 1, [SOMEDAY]: 2 }
const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000)

/** The bucket a dated task belongs in once its day is this close. */
export function horizonBucket(date, today, { nextUpDays = 3, nextWeekDays = 7 } = {}) {
   const days = daysBetween(today, date)
   if (days <= nextUpDays) return NEXTUP
   if (days <= nextWeekDays) return NEXTWEEK
   return SOMEDAY
}

/** Where a dated backlog task should move, or null if it stays: only ever closer, never back out. */
export function closerBucket(task, today, horizons) {
   const date = task.backlog?.activationDate
   if (task.list !== BACKLOG || !date || isRecurring(task)) return null
   const target = horizonBucket(date, today, horizons)
   return RANK[target] < RANK[bucketOf(task)] ? target : null
}

/** Dated tasks move closer as their day approaches. Same array when nothing moves. */
export function advanceDated(taskList, today, horizons) {
   let changed = false
   const next = taskList.map(t => {
      const target = closerBucket(t, today, horizons)
      if (!target) return t
      changed = true
      return { ...t, backlog: { ...t.backlog, bucket: target } }
   })
   return changed ? next : taskList
}

/** Next Week tasks whose soft date has come go back to the end of Next Up. */
export function returnSoftDated(taskList, today) {
   const due = (t) => t.list === BACKLOG && bucketOf(t) === NEXTWEEK && t.backlog?.softDate && t.backlog.softDate <= today
   const back = taskList.filter(due)
   if (!back.length) return taskList
   return [
      ...taskList.filter(t => !due(t)),
      ...back.map(t => ({ ...t, backlog: { ...t.backlog, bucket: NEXTUP, softDate: null } })),
   ]
}
