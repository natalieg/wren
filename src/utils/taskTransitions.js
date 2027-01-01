import { DONE, ACTIVE, BACKLOG, PAUSED, RETIRED, NEXTUP } from './constants'
import { minutesWithoutDay, nextSession, sessionsOf, todayKey, waitsForSession, withDayPlan } from './dayPlan'
import { dayKeyToString } from './rollover'
import { secondsOn } from './trackedByDay'

// a paused or retired habit leaves everything that plans it
const rest = (t) => ({ ...t, blockId: undefined, backlog: undefined })

/** postponed = on how many days a task was put off. A habit also keeps a lifetime number,
 * replanning it only resets the visible one. */
function shiftPostponed(task, delta) {
   const { postponed = 0, recurring } = task
   const shift = (n) => Math.max(n + delta, 0)
   return {
      ...task, postponed: shift(postponed) || undefined,
      ...(recurring?.active ? { recurring: { ...recurring, postponedTotal: shift(recurring.postponedTotal ?? postponed) } } : {}),
   }
}
// habits keep the days too, for the strip on the habits page
const withPostponedDays = (task, change) => task.recurring?.active
   ? { ...task, recurring: { ...task.recurring, postponedDays: change(task.recurring.postponedDays ?? []) } }
   : task
// once per day, postponedOn remembers which one
const countPostponed = (task, today = todayKey()) => task.postponedOn === today ? task
   : { ...withPostponedDays(shiftPostponed(task, 1), days => [...days.filter(d => d !== today), today]), postponedOn: today }
// back on the same day: it wasn't put off after all
const takeBackPostponed = (task, today = todayKey()) => task.postponedOn === today
   ? { ...withPostponedDays(shiftPostponed(task, -1), days => days.filter(d => d !== today)), postponedOn: undefined }
   : task

/** Day change: habits that are still open count as postponed, see the habits settings. */
export const countUnfinishedHabits = (taskList) =>
   taskList.map(t => t.list === ACTIVE && t.recurring?.active ? shiftPostponed(t, 1) : t)

// List transition rules: enter/leave callbacks transform the task.
// position: 'end' moves task to end of list. recurring.count tracks completions.
function countCompletion(task, delta) {
   if (!task.recurring || delta === 0) return task
   const count = Math.max(0, (task.recurring.count ?? 0) + delta)
   return { ...task, recurring: { ...task.recurring, count } }
}

export const listRules = {
   [DONE]: {
      // entering done increments completion count, and drops out of note-sync (can't be synced into anymore)
      enter: (t, from) => countCompletion(
         { ...t, previousList: from, finishedTimestamp: new Date(), noteSynch: false }, 1),
      // leaving done decrements completion count
      leave: (t) => countCompletion(
         { ...t, previousList: undefined, finishedTimestamp: null }, -1),
   },
   [ACTIVE]: {
      // ACTIVE clears the bucket
      // newDay: the rollover brought it back, so yesterday's postpone stays counted
      enter: (t, from, { newDay } = {}) => ({ ...(newDay ? { ...t, postponedOn: undefined } : takeBackPostponed(t)), backlog: undefined }),
      position: 'end',
   },
   [BACKLOG]: {
      // parking takes a task out of its time block; leaving the day list counts as postponed
      enter: (t, from, opts = {}) => ({
         // done for today (restDay) or waiting for its next session (planned) isn't postponed
         ...(from === ACTIVE && !opts.restDay && !opts.planned ? countPostponed(t) : t),
         blockId: undefined,
         backlog: {
            bucket: opts.bucket ?? t.backlog?.bucket ?? NEXTUP,
            activationDate: t.backlog?.activationDate ?? nextSession(t)?.day ?? null,
            ...(opts.restDay ? { restDay: opts.restDay } : {}),
         },
      }),
      // postponed tasks were picked for a day once, so they go back to the front
      startFrom: ACTIVE,
   },
   [PAUSED]: { enter: rest },
   [RETIRED]: { enter: rest },
}

// Apply list change to task (pure function)
export function applyListChange(task, target, opts = {}) {
   const from = task.list
   if (from === target) return task
   let next = { ...task, list: target }
   next = listRules[from]?.leave?.(next, target) ?? next
   next = listRules[target]?.enter?.(next, from, opts) ?? next
   return next
}

/** Saves a day plan and puts the task where it belongs: a session today brings it onto the day list,
 * with everything planned for later days it waits for the first of them. A running task stays. */
export function planTask(taskList, id, plan, today, { isRunning = false } = {}) {
   const task = taskList.find(t => t.id === id)
   if (!task) return taskList
   const next = withDayPlan(task, plan, today)
   const rest = taskList.filter(t => t.id !== id)
   // only when today got more: a leftover part of today must not undo "done for today"
   const moreToday = (plan[today] ?? 0) > (task.dayPlan?.[today] ?? 0)
   if (next.list === BACKLOG && moreToday && sessionsOf(next, today)[0]?.day === today) return [...rest, applyListChange(next, ACTIVE)]
   if (!isRunning && waitsForSession(next, today) && minutesWithoutDay(next, today) === 0) {
      const restDay = secondsOn(next, dayKeyToString(today)) > 0 ? today : undefined
      return [applyListChange(next, BACKLOG, { bucket: NEXTUP, planned: true, restDay }), ...rest]
   }
   return taskList.map(t => t.id === id ? next : t)
}

// Check if target list positions task at end
export function entersAtEnd(target) {
   return listRules[target]?.position === 'end'
}

// a drag from the day list into the backlog counts as postponed, one back onto it takes that back
export function countDragPostpone(taskList, id, fromList) {
   return taskList.map(t => {
      if (t.id !== id || t.list === fromList) return t
      if (fromList === ACTIVE && t.list === BACKLOG) return countPostponed(t)
      return fromList === BACKLOG && t.list === ACTIVE ? takeBackPostponed(t) : t
   })
}

// Check if a task coming from `from` goes to the front of target
export function entersAtStart(target, from) {
   return listRules[target]?.startFrom === from
}
