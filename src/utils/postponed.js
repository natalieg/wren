import { DONE } from './constants'
import { isRecurring } from './recurring'
import { loadSettings } from './settings'

/** "on done" is off in the habits settings: a finished habit takes its count into the next round. */
export const keepsCountWhenDone = (task, settings) => isRecurring(task) && settings?.postponedResetOnDone === false

// the badge starts at 2, below that there's nothing to reset
export const canResetPostponed = (task, settings = loadSettings()) =>
   settings.postponedResetManually && isRecurring(task) && task.postponed >= 2
   && (task.list !== DONE || keepsCountWhenDone(task, settings))

/** Counter back to zero on every task of the habit, the lifetime number stays. */
export const resetPostponed = (taskList, habitId) =>
   taskList.map(t => t.recurring?.id === habitId && t.postponed ? { ...t, postponed: undefined } : t)

/** A day got unticked again: the count it had reset comes back. */
export const restorePostponed = (taskList, habitId, count) =>
   taskList.map(t => t.recurring?.id === habitId && t.list !== DONE && count ? { ...t, postponed: (t.postponed ?? 0) + count } : t)

/** 'red', 'yellow' or null for a habit's postponed counter. Red wins when both fit. */
export function postponedLevel(task, { postponedColors, postponedYellow, postponedRed } = {}) {
   if (!postponedColors || !isRecurring(task)) return null
   const days = task.postponed ?? 0
   return days >= postponedRed ? 'red' : days >= postponedYellow ? 'yellow' : null
}
