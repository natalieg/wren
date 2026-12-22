import { BACKLOG, NEXTUP } from './constants'
import { addDays } from './rollover'
import { isRecurring } from './recurring'

export const LIMIT_TASKS = 'tasks'
export const LIMIT_HOURS = 'hours'

export const isNextUp = (t) => t.list === BACKLOG && (t.backlog?.bucket ?? NEXTUP) === NEXTUP
const dateOf = (t) => t.backlog?.activationDate ?? null
const minutesOf = (t) => Number(t.time) || 0

// takes from the front of the queue what fits next to the day's dated tasks, never skips ahead
function takeForDay(queue, dated, mode, limit) {
   if (!limit) return { taken: queue.splice(0), over: false }
   if (mode === LIMIT_HOURS) {
      let budget = limit * 60 - dated.reduce((sum, t) => sum + minutesOf(t), 0)
      const taken = []
      while (queue.length && minutesOf(queue[0]) <= budget) {
         budget -= minutesOf(queue[0])
         taken.push(queue.shift())
      }
      // one task bigger than the whole limit would block the list forever
      if (!taken.length && !dated.length && queue.length) taken.push(queue.shift())
      return { taken, over: budget < 0 }
   }
   return { taken: queue.splice(0, Math.max(0, limit - dated.length)), over: dated.length > limit }
}

/** Plans Next Up day by day from firstDay: dated tasks take their day first, the rest
 * fill up to the limit in list order. Habits stay out, they keep their own rhythm. */
export function planNextUp(taskList, { mode = LIMIT_TASKS, limit = 0 } = {}, firstDay, maxDays = 120) {
   const backlog = taskList.filter(t => t.list === BACKLOG && !isRecurring(t))
   const dated = backlog.filter(dateOf)
   const queue = backlog.filter(t => isNextUp(t) && !dateOf(t))
   const dayOf = new Map()
   let over = false
   let day = firstDay
   for (let i = 0; i < maxDays; i++, day = addDays(day, 1)) {
      const datedToday = dated.filter(t => i === 0 ? dateOf(t) <= day : dateOf(t) === day)
      const { taken, over: dayOver } = takeForDay(queue, datedToday, mode, limit)
      if (i === 0) over = dayOver
      for (const t of [...datedToday, ...taken]) dayOf.set(t.id, day)
      if (!queue.length && !dated.some(t => dateOf(t) > day)) break
   }
   return { dayOf, over }
}

/** Next Up split for the Backlog page: what comes on firstDay, and what waits (in list order). */
export function splitNextUp(taskList, limitSettings, firstDay) {
   const { dayOf, over } = planNextUp(taskList, limitSettings, firstDay)
   const nextUp = taskList.filter(isNextUp)
   const comes = (t) => isRecurring(t) || dayOf.get(t.id) === firstDay
   const lastDay = nextUp.reduce((last, t) => (dayOf.get(t.id) ?? firstDay) > last ? dayOf.get(t.id) : last, firstDay)
   return { coming: nextUp.filter(comes), waiting: nextUp.filter(t => !comes(t)), dayOf, over, lastDay }
}

export const sumMinutes = (tasks) => tasks.reduce((sum, t) => sum + minutesOf(t), 0)

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
// 'Fri' within the next week, '03.01.' further out
export function dayLabel(dayKey, todayKey) {
   if (dayKey === addDays(todayKey, 1)) return 'tomorrow'
   const [y, m, d] = dayKey.split('-')
   if (dayKey <= addDays(todayKey, 6)) return WEEKDAYS[new Date(y, m - 1, d).getDay()]
   return `${d}.${m}.`
}
