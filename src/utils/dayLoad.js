import { minutesLeft } from './blocks'
import { ACTIVE, BACKLOG, DONE } from './constants'
import { sessionsOf } from './dayPlan'
import { LIMIT_HOURS, planNextUp } from './nextUpLimit'
import { groupHabits, isResting, nextDueDay, rhythmOf } from './recurring'
import { minutesOpen } from './trackedByDay'

const FULL_MINUTES = 5 * 60
// the Next Up hour limit says what a full day is, else 5h
export const fullDayMinutes = ({ mode, limit }) => mode === LIMIT_HOURS && limit > 0 ? limit * 60 : FULL_MINUTES

/** Minutes other tasks already take per day, an estimate: { day: minutes }.
 * Counts the day list, planned sessions, the Next Up forecast and habits by their rhythm.
 * days: consecutive day keys starting with today */
export function dayLoads(taskList, exceptId, days, limitSettings) {
   const [today, tomorrow] = days
   const others = taskList.filter(t => t.id !== exceptId)
   const loads = Object.fromEntries(days.map(d => [d, 0]))
   const add = (day, minutes) => { if (day in loads) loads[day] += minutes }

   add(today, minutesLeft(others.filter(t => t.list === ACTIVE), others.filter(t => t.list === DONE)))

   const { dayOf } = planNextUp(others, limitSettings, tomorrow)
   for (const task of others) {
      const sessions = sessionsOf(task, today)
      if (sessions.length) sessions.filter(s => s.day > today).forEach(s => add(s.day, s.minutes))
      else if (dayOf.has(task.id)) add(dayOf.get(task.id), minutesOpen(task))
   }

   for (const { task } of groupHabits(others)) {
      if (isResting(task)) continue
      const rhythm = rhythmOf(task.recurring)
      let day = task.list === BACKLOG ? task.backlog?.activationDate ?? tomorrow : nextDueDay(rhythm, today)
      while (day <= days.at(-1)) {
         add(day, parseInt(task.time) || 0)
         day = nextDueDay(rhythm, day)
      }
   }
   return loads
}
