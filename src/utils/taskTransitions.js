import { DONE, ACTIVE, BACKLOG, PAUSED, RETIRED, NEXTUP } from './constants'
import { nextSession } from './dayPlan'

// a paused or retired habit leaves everything that plans it
const rest = (t) => ({ ...t, blockId: undefined, backlog: undefined })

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
      enter: (t) => ({ ...t, backlog: undefined }),
      position: 'end',
   },
   [BACKLOG]: {
      // parking takes a task out of its time block; leaving the day list counts as postponed
      enter: (t, from, opts = {}) => ({
         ...t,
         // done for today (restDay) or waiting for its next session (planned) isn't postponed
         ...(from === ACTIVE && !opts.restDay && !opts.planned ? { postponed: (t.postponed ?? 0) + 1 } : {}),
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

// Check if target list positions task at end
export function entersAtEnd(target) {
   return listRules[target]?.position === 'end'
}

// a drag that started on the day list and ended in the backlog counts as postponed, once
export function countDragPostpone(taskList, id, fromList) {
   if (fromList !== ACTIVE) return taskList
   return taskList.map(t => t.id === id && t.list === BACKLOG ? { ...t, postponed: (t.postponed ?? 0) + 1 } : t)
}

// Check if a task coming from `from` goes to the front of target
export function entersAtStart(target, from) {
   return listRules[target]?.startFrom === from
}
