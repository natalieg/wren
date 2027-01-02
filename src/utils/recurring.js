import { ACTIVE, BACKLOG, DONE, PAUSED, RETIRED, NEXTUP, NEXTWEEK, CHECKED, UNCHECKED } from './constants'
import { newTaskId } from './taskId'
import { formatClockTime } from './formatTime'
import { addDays, logicalDayKey, weekdayOf } from './rollover'
import { applyListChange } from './taskTransitions'
import { untickAll } from './subtasks'
import { ageOf } from './taskAge'
import { loadSettings } from './settings'

/** Habit exists only as its tasks. `recurring.id` is the habit id; losing the last task loses recurrence settings. */

export function isRecurring(task) {
   return !!task?.recurring?.active
}

/** Next occurrence of a habit: new task with only the habit's core properties, excluding time tracking and previous state. */
export function nextOccurrence(task, { list = ACTIVE, bucket = NEXTUP, activationDate = null, resetCount = loadSettings().postponedResetOnDone } = {}) {
   const next = {
      id: newTaskId(),
      label: task.label,
      time: task.time,
      list,
      recurring: { ...task.recurring },
      // the habit's age, not the round's
      ...ageOf(task),
   }
   if (task.project) next.project = task.project
   if (!resetCount && task.postponed) next.postponed = task.postponed
   // notes carry over by default, checklists start fresh each day
   if (carriesNotes(task.recurring)) {
      if (task.notes) next.notes = task.notes.replaceAll(CHECKED, UNCHECKED)
      if (task.subtasks?.length) {
         next.subtasks = untickAll(task.subtasks)
         next.syncTime = task.syncTime
         next.ownTime = task.ownTime
      }
   } else {
      // without its subtasks the habit goes back to its own time
      next.time = task.ownTime ?? task.time
   }
   if (list === BACKLOG) next.backlog = { bucket, activationDate }
   return next
}

// on unless switched off, so legacy habits carry their notes too
export const carriesNotes = (recurring) => recurring?.carryNotes !== false

// legacy habits have no rhythm and were always daily
export const rhythmOf = (recurring) => recurring?.rhythm ?? { type: 'daily' }

const sameRhythm = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/** Sets a rhythm and logs since when it counts: rhythmLog = [{ from, rhythm }], oldest first.
 * from: null = since ever, no log = never changed. Only the last change of a day stays. */
function withRhythm(recurring, rhythm, today) {
   const log = recurring.rhythmLog ?? [{ from: recurring.startDate ?? null, rhythm: rhythmOf(recurring) }]
   const earlier = log.filter(entry => entry.from !== today)
   const isBack = earlier.length > 0 && sameRhythm(earlier.at(-1).rhythm, rhythm)
   const rhythmLog = isBack ? earlier : [...earlier, { from: today, rhythm }]
   return { ...recurring, rhythm, rhythmLog }
}

/** The recurring block after picking a rhythm for a plain task. An old habit gets its id, count and pauses back. */
export function startRecurring(task, rhythm, today) {
   const old = task.recurring
   return {
      ...(old?.id ? withRhythm(old, rhythm, today) : { ...old, rhythm }), active: true, interval: 1, unit: 'day',
      id: old?.id || crypto.randomUUID(),
      startDate: old?.startDate ?? today,
      // a pin set before becomes the habit's daily time
      fixedTime: old?.fixedTime ?? (task.fixedStart ? formatClockTime(task.fixedStart) : undefined),
   }
}

/** A brand new habit. Starts today, with weekdays on the first of them: until then it waits in the backlog. */
export function newHabit(label, time, rhythm, today) {
   const task = { id: newTaskId(), label: label.trim(), time, createdAt: new Date().toISOString() }
   const due = rhythm.type === 'weekdays' ? nextDueDay(rhythm, addDays(today, -1)) : today
   return {
      ...task, recurring: startRecurring(task, rhythm, today),
      ...(due === today ? { list: ACTIVE } : { list: BACKLOG, backlog: { bucket: NEXTWEEK, activationDate: due } }),
   }
}

/** First day ('YYYY-MM-DD') the habit is due again after being done on doneDay. */
export function nextDueDay(rhythm, doneDay) {
   if (rhythm.type === 'everyN') return addDays(doneDay, Math.max(1, rhythm.n || 1))
   if (rhythm.type === 'weekdays' && rhythm.days?.length) {
      for (let i = 1; i <= 7; i++) {
         const day = addDays(doneDay, i)
         if (rhythm.days.includes(weekdayOf(day))) return day
      }
   }
   return addDays(doneDay, 1)
}

const WEEKDAY_NAMES = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
// Monday-first order for pickers and labels
export const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0].map(day => ({ day, name: WEEKDAY_NAMES[day] }))

export function rhythmLabel(rhythm) {
   if (rhythm.type === 'everyN') return rhythm.n > 1 ? `every ${rhythm.n} days` : 'daily'
   if (rhythm.type === 'weekdays' && rhythm.days?.length) {
      return WEEKDAYS.filter(w => rhythm.days.includes(w.day)).map(w => w.name).join(' ')
   }
   return 'daily'
}

/** Patches recurring on every task of the habit, so whichever copy rolls over carries it. */
export function patchHabit(taskList, habitId, patch) {
   return taskList.map(t => t.recurring?.id === habitId ? { ...t, recurring: { ...t.recurring, ...patch } } : t)
}

// count lives on every copy, copies can disagree, so shift from the highest
export function shiftHabitCount(taskList, habitId, delta) {
   const counts = taskList.filter(t => t.recurring?.id === habitId).map(t => t.recurring.count ?? 0)
   if (counts.length === 0) return taskList
   return patchHabit(taskList, habitId, { count: Math.max(0, Math.max(...counts) + delta) })
}

// a new rhythm is a fresh start, so the postponed count goes back to zero (habits settings)
export function setHabitRhythm(taskList, habitId, rhythm, today, { resetCount = loadSettings().postponedResetOnReplan } = {}) {
   return taskList.map(t => t.recurring?.id === habitId
      ? { ...t, ...(resetCount ? { postponed: undefined } : {}), recurring: { ...withRhythm(t.recurring, rhythm, today), startDate: t.recurring.startDate ?? today } }
      : t)
}

// True if another task carries this habit (safe to remove this one)
export function hasOtherOccurrence(taskList, task) {
   const habitId = task?.recurring?.id
   if (!habitId) return false
   return taskList.some(t => t.id !== task.id && t.recurring?.id === habitId)
}

// True if habit already has an open task (prevents duplicate rollover)
export function hasOpenOccurrence(taskList, habitId) {
   if (!habitId) return false
   return taskList.some(t => t.list !== DONE && t.recurring?.id === habitId)
}

// paused or retired: no new tasks until it's brought back
export const isResting = (task) => task?.list === PAUSED || task?.list === RETIRED

// the open task waits in the given list, so rollover brings no new one
function restHabit(taskList, habitId, list, today) {
   const tasks = taskList.filter(t => isRecurring(t) && t.recurring.id === habitId)
   if (tasks.length === 0) return taskList
   const openIds = new Set(tasks.filter(t => t.list !== DONE).map(t => t.id))
   // already done today: a fresh task carries the rest
   const next = openIds.size > 0
      ? taskList.map(t => openIds.has(t.id) ? applyListChange(t, list) : t)
      : [...taskList, nextOccurrence(tasks.at(-1), { list })]
   return patchHabit(next, habitId, { pauses: [...(tasks[0].recurring.pauses ?? []), { from: today }] })
}

const habitIsIn = (taskList, habitId, isIn) => taskList.some(t => t.recurring?.id === habitId && isIn(t))

/** Pauses a habit, it's meant to come back. */
export function pauseHabit(taskList, habitId, today) {
   return habitIsIn(taskList, habitId, isResting) ? taskList : restHabit(taskList, habitId, PAUSED, today)
}

/** Retires a habit: a finished chapter that keeps its count. Ends a running pause. */
export function retireHabit(taskList, habitId, today) {
   if (habitIsIn(taskList, habitId, t => t.list === RETIRED)) return taskList
   return restHabit(endPause(taskList, habitId, today), habitId, RETIRED, today)
}

/** Closes the running pause; one that ended on its first day leaves no trace. */
export function endPause(taskList, habitId, today) {
   const pauses = taskList.find(t => t.recurring?.id === habitId)?.recurring.pauses ?? []
   return patchHabit(taskList, habitId, {
      pauses: pauses.map(p => p.to ? p : { from: p.from, to: today }).filter(p => p.from !== p.to),
   })
}

// the running pause of a paused or retired task, { from, until? }
export const openPause = (task) => isResting(task) ? task.recurring?.pauses?.find(p => !p.to) : undefined

/** The day a paused habit comes back on its own, null = open end. */
export function setPauseUntil(taskList, habitId, date) {
   const pauses = taskList.find(t => t.recurring?.id === habitId)?.recurring.pauses ?? []
   return patchHabit(taskList, habitId, {
      pauses: pauses.map(p => p.to ? p : { from: p.from, ...(date ? { until: date } : {}) }),
   })
}

/** Resumes every habit whose pause is over. */
export function resumeDueHabits(taskList, today, rolloverHour) {
   const due = taskList.filter(t => openPause(t)?.until <= today).map(t => t.recurring.id)
   return [...new Set(due)].reduce((list, habitId) => resumeHabit(list, habitId, today, rolloverHour), taskList)
}

/** Back from pause or retirement: due today, unless it was done today or its weekdays say otherwise. */
export function resumeHabit(taskList, habitId, today, rolloverHour) {
   const rhythm = rhythmOf(taskList.find(t => t.recurring?.id === habitId)?.recurring)
   const doneToday = taskList.some(t => t.recurring?.id === habitId && t.list === DONE &&
      t.finishedTimestamp && logicalDayKey(new Date(t.finishedTimestamp), rolloverHour) === today)
   const due = doneToday ? nextDueDay(rhythm, today)
      : rhythm.type === 'weekdays' ? nextDueDay(rhythm, addDays(today, -1)) : today
   const resumed = taskList.map(t => {
      if (!isResting(t) || t.recurring?.id !== habitId) return t
      if (due <= today) return applyListChange(t, ACTIVE)
      return { ...applyListChange(t, BACKLOG), backlog: { bucket: NEXTWEEK, activationDate: due } }
   })
   return endPause(resumed, habitId, today)
}

const dueAfter = (rhythm, doneDays) => doneDays.length > 0 ? nextDueDay(rhythm, [...doneDays].sort().at(-1)) : null

/** A past day got ticked or unticked: the open task moves to the day it's due now. Days picked by hand stay. */
export function rescheduleHabit(taskList, habitId, daysBefore, daysAfter, today) {
   return taskList.map(t => {
      if (!isRecurring(t) || t.recurring.id !== habitId) return t
      const rhythm = rhythmOf(t.recurring)
      const before = dueAfter(rhythm, daysBefore)
      const due = dueAfter(rhythm, daysAfter)
      if (before === due) return t
      const isLater = due !== null && due > today
      // already worked on today: it stays
      const canWait = t.list === ACTIVE && !t.trackedTime
      const wasWaiting = t.list === BACKLOG && before !== null && t.backlog?.activationDate === before && t.postponedOn !== today
      if (wasWaiting && !isLater) return applyListChange(t, ACTIVE)
      if (!(isLater && (canWait || wasWaiting))) return t
      return { ...applyListChange(t, BACKLOG, { planned: true }), backlog: { bucket: NEXTWEEK, activationDate: due } }
   })
}

/** One entry per active habit; a paused or retired task stands for it, else the open one, else the last finished one. */
export function groupHabits(taskList) {
   const byId = new Map()
   for (const task of taskList) {
      if (!isRecurring(task)) continue
      const habitId = task.recurring.id
      const tasks = byId.get(habitId) ?? []
      tasks.push(task)
      byId.set(habitId, tasks)
   }
   return [...byId.entries()].map(([id, tasks]) => {
      const task = tasks.find(isResting) ?? tasks.find(t => t.list !== DONE) ?? tasks[tasks.length - 1]
      const count = Math.max(...tasks.map(t => t.recurring.count ?? 0))
      return { id, task, count }
   })
}

/** "Not today" was picked today, unlike a habit that simply isn't due. */
export const isPutOff = (task, today) => task.list === BACKLOG && task.postponedOn === today

/** Running habits as the day needs them: open today, not due today, done, put off today. */
export function sortHabits(habits, today) {
   const rank = ({ task }) => task.list === DONE ? 2 : isPutOff(task, today) ? 3 : task.list === BACKLOG ? 1 : 0
   return habits.filter(h => !isResting(h.task)).sort((a, b) => rank(a) - rank(b))
}

/** Ends a habit: open tasks go, finished ones stay as plain tasks so nothing grows back. */
export function endHabit(taskList, habitId) {
   const isOfHabit = (t) => isRecurring(t) && t.recurring.id === habitId
   return taskList
      .filter(t => !(isOfHabit(t) && t.list !== DONE))
      .map(t => isOfHabit(t) ? { ...t, recurring: { ...t.recurring, active: false } } : t)
}

/** Returns replacement tasks for habits whose last task was removed. Prevents accidental recurrence deletion. */
export function reviveOrphanedHabits(remaining, removed, opts) {
   const alive = new Set(remaining.filter(t => t.recurring?.id).map(t => t.recurring.id))
   const revived = []
   for (const task of removed) {
      const habitId = task.recurring?.id
      if (!isRecurring(task) || alive.has(habitId)) continue
      alive.add(habitId) // several finished days of one habit produce one replacement
      // a paused or retired habit stays that way
      const resting = removed.find(t => isResting(t) && t.recurring?.id === habitId)
      revived.push(nextOccurrence(task, resting ? { list: resting.list } : opts))
   }
   return revived
}
