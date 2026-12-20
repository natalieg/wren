import { ACTIVE, BACKLOG, DONE, NEXTUP, CHECKED, UNCHECKED } from './constants'
import { newTaskId } from './taskId'
import { addDays, weekdayOf, logicalDayKey } from './rollover'
import { formatClockTime } from './formatTime'
import { loadSettings } from './settings'

/** Habit exists only as its tasks. `recurring.id` is the habit id; losing the last task loses recurrence settings. */

export function isRecurring(task) {
   return !!task?.recurring?.active
}

/** The `recurring` value after flipping it. Switching off keeps id, rhythm and count. */
export function toggledRecurring(task) {
   if (task.recurring?.active) return { ...task.recurring, active: false }
   // a pin set before turning recurring on becomes the habit's daily time
   const fixedTime = task.recurring?.fixedTime ?? (task.fixedStart ? formatClockTime(task.fixedStart) : undefined)
   return { active: true, interval: 1, unit: 'day', id: task.recurring?.id || crypto.randomUUID(), fixedTime,
      startDate: task.recurring?.startDate ?? logicalDayKey(new Date(), loadSettings().rolloverHour) }
}

/** Next occurrence of a habit: new task with only the habit's core properties, excluding time tracking and previous state. */
export function nextOccurrence(task, { list = ACTIVE, bucket = NEXTUP, activationDate = null } = {}) {
   const next = {
      id: newTaskId(),
      label: task.label,
      time: task.time,
      list,
      recurring: { ...task.recurring },
   }
   // notes carry over by default, checklists start fresh each day
   if (carriesNotes(task.recurring) && task.notes) next.notes = task.notes.replaceAll(CHECKED, UNCHECKED)
   if (list === BACKLOG) next.backlog = { bucket, activationDate }
   return next
}

// on unless switched off, so legacy habits carry their notes too
export const carriesNotes = (recurring) => recurring?.carryNotes !== false

// legacy habits have no rhythm and were always daily
export const rhythmOf = (recurring) => recurring?.rhythm ?? { type: 'daily' }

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

export function setHabitRhythm(taskList, habitId, rhythm, today) {
   return taskList.map(t => t.recurring?.id === habitId
      ? { ...t, recurring: { ...t.recurring, rhythm, startDate: t.recurring.startDate ?? today } }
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

/** One entry per active habit; the open task stands for it, else the last finished one. */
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
      const task = tasks.find(t => t.list !== DONE) ?? tasks[tasks.length - 1]
      const count = Math.max(...tasks.map(t => t.recurring.count ?? 0))
      return { id, task, count }
   })
}

/** Returns replacement tasks for habits whose last task was removed. Prevents accidental recurrence deletion. */
export function reviveOrphanedHabits(remaining, removed, opts) {
   const alive = new Set(remaining.filter(t => t.recurring?.id).map(t => t.recurring.id))
   const revived = []
   for (const task of removed) {
      const habitId = task.recurring?.id
      if (!isRecurring(task) || alive.has(habitId)) continue
      alive.add(habitId) // several finished days of one habit produce one replacement
      revived.push(nextOccurrence(task, opts))
   }
   return revived
}
