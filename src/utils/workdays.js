import { isBlock } from './blocks'
import { DONE } from './constants'
import { effectiveMinutes, secondsToMinutes } from './formatTime'
import { onDay } from './dayPlan'
import { secondsBefore } from './trackedByDay'

/** History for display: a task shows up on every day it was worked on, not only where it was finished.
 * Only computed, nothing of it gets stored. Rows get minutes (that day's), and
 * workedOn on days it wasn't finished, soFar = minutes up to and including that day. */
export function historyByDay(history, taskList) {
   const days = new Map(history.map(entry => [entry.date, { ...entry, tasks: [] }]))
   const worked = []

   const addWorkedDays = (task, finishedDay) => {
      for (const [day, seconds] of Object.entries(task.trackedByDay || {})) {
         if (day === finishedDay || seconds < 60) continue
         worked.push([day, {
            id: task.id, label: task.label, workedOn: true, minutes: secondsToMinutes(seconds),
            soFar: secondsToMinutes(secondsBefore(task, day) + seconds),
            planned: isBlock(task) ? 0 : parseInt(task.time) || 0,
         }])
      }
   }

   for (const entry of history) {
      for (const task of entry.tasks) {
         const part = onDay(task, entry.date)
         const minutes = effectiveMinutes(part.trackedTime, part.time) || 0
         days.get(entry.date).tasks.push({
            ...task, minutes, ...(part === task ? {} : { soFar: secondsToMinutes(task.trackedTime) }),
         })
         addWorkedDays(task, entry.date)
      }
   }
   // finished ones are in the history already
   taskList.filter(t => t.list !== DONE).forEach(t => addWorkedDays(t))

   // after the finished ones of their day
   for (const [day, row] of worked) {
      if (!days.has(day)) days.set(day, { date: day, tasks: [] })
      days.get(day).tasks.push(row)
   }
   return [...days.values()].sort((a, b) => new Date(b.date) - new Date(a.date))
}
