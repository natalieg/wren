import { isBlock } from './blocks'
import { ACTIVE, BACKLOG } from './constants'
import { isRecurring } from './recurring'
import { logicalDayKey, logicalDayString } from './rollover'
import { loadSettings } from './settings'
import { tickedSeconds } from './subtasks'

/** "Done for today": worked on but not finished. Habits come back by their rhythm, blocks never leave the day. */
export function canRestToday(task, isRunning) {
   if (task.list !== ACTIVE || isRecurring(task) || isBlock(task)) return false
   return isRunning || task.trackedByDay?.[logicalDayString(new Date(), loadSettings().rolloverHour)] > 0
      // ticked without the timer is work too
      || tickedSeconds(task) > 0
}

export const restsToday = (task) =>
   task.list === BACKLOG && task.backlog?.restDay === logicalDayKey(new Date(), loadSettings().rolloverHour)
