import { ACTIVE, BACKLOG, NEXTUP } from './constants'
import { addDays } from './rollover'
import { isRecurring } from './recurring'
import { isBlock } from './blockKind'
import { nextSession, sessionsOf, waitsForSession } from './dayPlan'
import { minutesOpen } from './subtasks'
import { loadSettings } from './settings'

export const LIMIT_TASKS = 'tasks'
export const LIMIT_HOURS = 'hours'

export const isNextUp = (t) => t.list === BACKLOG && (t.backlog?.bucket ?? NEXTUP) === NEXTUP
const dateOf = (t) => t.backlog?.activationDate ?? null
// a spread task takes its next session, a half done one its other half
const minutesOf = (t) => nextSession(t)?.minutes ?? minutesOpen(t)

/** Tasks on the day list that would still be there on that day. Habits and blocks don't count. */
export const leftoverOn = (taskList, day) =>
   taskList.filter(t => t.list === ACTIVE && !isRecurring(t) && !isBlock(t) && !waitsForSession(t, day))

const leftoverMinutes = (tasks, day) => tasks.reduce((sum, t) => {
   const [first] = sessionsOf(t, day)
   return sum + (first?.day === day ? first.minutes : minutesOpen(t))
}, 0)

// takes from the front of the queue what fits next to the day's dated and leftover tasks, never skips ahead
function takeForDay(queue, dated, leftover, day, mode, limit) {
   if (!limit) return { taken: queue.splice(0), over: false }
   if (mode === LIMIT_HOURS) {
      const free = limit * 60 - dated.reduce((sum, t) => sum + minutesOf(t), 0)
      let budget = free - leftoverMinutes(leftover, day)
      const taken = []
      while (queue.length && minutesOf(queue[0]) <= budget) {
         budget -= minutesOf(queue[0])
         taken.push(queue.shift())
      }
      // one task bigger than the whole limit would block the list forever
      if (!taken.length && !dated.length && !leftover.length && queue.length) taken.push(queue.shift())
      return { taken, over: free < 0 }
   }
   return { taken: queue.splice(0, Math.max(0, limit - dated.length - leftover.length)), over: dated.length > limit }
}

/** Plans Next Up day by day from firstDay: dated tasks take their day first, the rest
 * fill up to the limit in list order. Habits stay out, they keep their own rhythm.
 * countLeftover: open tasks of the day list take slots on firstDay, else they count as done by then. */
export function planNextUp(taskList, { mode = LIMIT_TASKS, limit = 0 } = {}, firstDay, { countLeftover = false, maxDays = 120 } = {}) {
   const leftover = countLeftover ? leftoverOn(taskList, firstDay) : []
   const backlog = taskList.filter(t => t.list === BACKLOG && !isRecurring(t))
   const dated = backlog.filter(dateOf)
   const queue = backlog.filter(t => isNextUp(t) && !dateOf(t))
   const dayOf = new Map()
   let over = false
   let day = firstDay
   for (let i = 0; i < maxDays; i++, day = addDays(day, 1)) {
      const datedToday = dated.filter(t => i === 0 ? dateOf(t) <= day : dateOf(t) === day)
      const { taken, over: dayOver } = takeForDay(queue, datedToday, i === 0 ? leftover : [], day, mode, limit)
      if (i === 0) over = dayOver
      for (const t of [...datedToday, ...taken]) dayOf.set(t.id, day)
      if (!queue.length && !dated.some(t => dateOf(t) > day)) break
   }
   return { dayOf, over }
}

/** How many unfinished tasks kept Next Up from bringing anything new that day, 0 when they didn't. */
export function heldBackBy(taskList, limitSettings, day) {
   const queue = taskList.filter(t => isNextUp(t) && !isRecurring(t) && !dateOf(t))
   const brings = (opts) => {
      const { dayOf } = planNextUp(taskList, limitSettings, day, opts)
      return queue.some(t => dayOf.get(t.id) === day)
   }
   return brings() && !brings({ countLeftover: true }) ? leftoverOn(taskList, day).length : 0
}

/** Next Up split for the Backlog page: what comes on firstDay, and what waits.
 * ifDone: the part of coming that only fits once today's open tasks are done.
 * Waiting reads as a timeline: by day, fixed dates first within their day, then list order. */
export function splitNextUp(taskList, limitSettings, firstDay) {
   const { dayOf, over } = planNextUp(taskList, limitSettings, firstDay)
   const nextUp = taskList.filter(isNextUp)
   // habits skip the limit: they come unless they wait for a later date
   const comes = (t) => isRecurring(t) ? !(dateOf(t) > firstDay) : dayOf.get(t.id) === firstDay
   const lastDay = nextUp.reduce((last, t) => (dayOf.get(t.id) ?? firstDay) > last ? dayOf.get(t.id) : last, firstDay)
   const dayKey = (t) => dayOf.get(t.id) ?? dateOf(t) ?? '9999-12-31'
   const waiting = nextUp.filter(t => !comes(t))
      .map((t, i) => ({ t, i }))
      .sort((a, b) => dayKey(a.t).localeCompare(dayKey(b.t)) || !!dateOf(b.t) - !!dateOf(a.t) || a.i - b.i)
      .map(({ t }) => t)
   // dated tasks from other buckets take a slot too, so they show in the box
   const datedElsewhere = taskList.filter(t => t.list === BACKLOG && !isNextUp(t) && !isRecurring(t) && dayOf.get(t.id) === firstDay)
   const { dayOf: sureDayOf } = planNextUp(taskList, limitSettings, firstDay, { countLeftover: true })
   const isSure = (t) => isRecurring(t) || sureDayOf.get(t.id) === firstDay
   const coming = [...nextUp.filter(comes), ...datedElsewhere]
   const ifDone = coming.filter(t => !isSure(t))
   const leftover = leftoverOn(taskList, firstDay)
   return {
      coming: [...coming.filter(isSure), ...ifDone], ifDone,
      openToday: leftover.length, openMinutes: leftoverMinutes(leftover, firstDay),
      waiting, dayOf, over, lastDay,
   }
}

/** Reorders Next Up the way it's shown: undated tasks swap places among themselves, dated
 * ones keep their spot by date. A drop on a dated row lands right after it, a drop on the
 * list itself (overId not shown) at the end. before=true always lands in front of overId,
 * anyDate=true lets dated tasks swap too (inside the Tomorrow box, where order is the day's order). */
export function reorderNextUp(taskList, shownIds, activeId, overId, { before = false, anyDate = false } = {}) {
   const byId = new Map(taskList.map(t => [t.id, t]))
   const movable = (id) => byId.has(id) && (anyDate || !dateOf(byId.get(id)))
   const order = shownIds.filter(movable)
   const from = order.indexOf(activeId)
   if (from === -1 || activeId === overId) return taskList

   const overAt = shownIds.indexOf(overId)
   let to
   if (overAt === -1) to = order.length - 1
   else if (movable(overId)) to = order.indexOf(overId) - (before && from < order.indexOf(overId) ? 1 : 0)
   else {
      const before = shownIds.slice(0, overAt).filter(movable).length
      to = from < before ? before - 1 : before
   }
   const next = [...order]
   next.splice(to, 0, next.splice(from, 1)[0])

   // write the new order back into the slots these tasks hold in the full list
   const inOrder = new Set(order)
   let k = 0
   return taskList.map(t => inOrder.has(t.id) ? byId.get(next[k++]) : t)
}

/** A fixed day for a backlog task, null clears it. Picking a day for a habit is a fresh start,
 * its postponed count goes back to zero. skip = only pushed a day further, that isn't one. */
export function withActivationDate(taskList, id, date, { skip = false, resetCount = loadSettings().postponedResetOnReplan } = {}) {
   return taskList.map(t => t.id === id && t.list === BACKLOG
      ? {
         ...t, backlog: { ...t.backlog, activationDate: date || null },
         ...(date && !skip && resetCount && isRecurring(t) ? { postponed: undefined } : {}),
      }
      : t)
}

export const sumMinutes = (tasks) => tasks.reduce((sum, t) => sum + minutesOf(t), 0)

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const SHOW_DAY = 'day'
export const SHOW_DATE = 'date'

// 'Fri' within the next week, 'Sun, 03.01.' further out or with full, only '03.01.' when dates are preferred
export function dayName(dayKey, todayKey, style = SHOW_DAY, { full = false } = {}) {
   const [y, m, d] = dayKey.split('-')
   const date = `${d}.${m}.`
   if (style === SHOW_DATE) return date
   const weekday = WEEKDAYS[new Date(y, m - 1, d).getDay()]
   return !full && dayKey <= addDays(todayKey, 6) ? weekday : `${weekday}, ${date}`
}

export const dayLabel = (dayKey, todayKey, style, opts) =>
   dayKey === addDays(todayKey, 1) ? 'tomorrow' : dayName(dayKey, todayKey, style, opts)

/** The day a backlog task likely comes up when it has no fixed date: soft date, else the
 * Next Up forecast. null when nobody knows (Someday, habits). */
export function estimatedDay(task, taskList, limitSettings, tomorrow) {
   if (task.list !== BACKLOG || isRecurring(task) || dateOf(task)) return null
   if (task.backlog?.softDate) return task.backlog.softDate
   return isNextUp(task) ? planNextUp(taskList, limitSettings, tomorrow).dayOf.get(task.id) ?? null : null
}
