import { isRecurring } from './recurring'

/** 'red', 'yellow' or null for a habit's postponed counter. Red wins when both fit. */
export function postponedLevel(task, { postponedColors, postponedYellow, postponedRed } = {}) {
   if (!postponedColors || !isRecurring(task)) return null
   const days = task.postponed ?? 0
   return days >= postponedRed ? 'red' : days >= postponedYellow ? 'yellow' : null
}
