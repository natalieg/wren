import { isBlock } from './blockKind'
import { ACTIVE, BACKLOG, DONE } from './constants'
import { minutesToSeconds, secondsToMinutes } from './formatTime'
import { dayKeyToString, logicalDayKey, logicalDayString } from './rollover'
import { loadSettings } from './settings'
import { minutesOpen, tickedSeconds } from './subtasks'
import { secondsBefore, secondsOn } from './trackedByDay'

/** task.dayPlan: { 'YYYY-MM-DD': minutes }, a long task spread over days.
 * Past days don't count anymore: a missed session is simply time without a day again. */

// habits have their rhythm, blocks belong to one day
export const canSpread = (task) => !isBlock(task) && !task.recurring?.active && task.list !== DONE

export const todayKey = () => logicalDayKey(new Date(), loadSettings().rolloverHour)
export const sumSessions = (sessions) => sessions.reduce((sum, s) => sum + s.minutes, 0)

/** Sessions from today on: [{ day, minutes }]. Never more than what's left, so extra
 * work shortens the next session first. */
export function sessionsOf(task, today = todayKey()) {
   if (!task.dayPlan || !canSpread(task)) return []
   const days = Object.keys(task.dayPlan).filter(d => d >= today && task.dayPlan[d] > 0).sort()
   const open = minutesOpen(task)
   let room = open
   const later = days.filter(d => d > today).reverse().map(day => {
      const minutes = Math.min(task.dayPlan[day], room)
      room -= minutes
      return { day, minutes }
   }).filter(s => s.minutes > 0).reverse()
   if (days[0] !== today) return later
   const minutes = Math.min(task.dayPlan[today], room + workedOn(task, today))
   return minutes > 0 ? [{ day: today, minutes }, ...later] : later
}

const workedOn = (task, dayKey) => secondsToMinutes(secondsOn(task, dayKeyToString(dayKey)))

export const nextSession = (task, today = todayKey()) => sessionsOf(task, today).find(s => s.day > today)

/** Ticked subtask time still to take off today's part. A session planned for today is already shorter by it. */
export const tickedToday = (task, runningSeconds, today = todayKey()) =>
   sessionsOf(task, today)[0]?.day === today ? 0 : tickedSeconds(task, runningSeconds)

/** Minutes left that have no day yet. */
export function minutesWithoutDay(task, today = todayKey()) {
   const sessions = sessionsOf(task, today)
   const todays = task.list === ACTIVE ? sessions.find(s => s.day === today)?.minutes ?? 0 : 0
   const later = sumSessions(sessions.filter(s => s.day > today))
   return Math.max(minutesOpen(task) - later - Math.max(todays - workedOn(task, today), 0), 0)
}

/** Saves a plan. A waiting task comes on its first session. */
export function withDayPlan(task, plan, today) {
   const next = { ...task, dayPlan: Object.keys(plan).length ? plan : undefined }
   if (task.list !== BACKLOG) return next
   const before = nextSession(task, today)?.day
   const { activationDate = null } = task.backlog ?? {}
   const day = nextSession(next, today)?.day ?? (activationDate === before ? null : activationDate)
   return { ...next, backlog: { ...task.backlog, activationDate: day } }
}

/** On the day list, but its next session is a later day. */
export const waitsForSession = (task, today) => {
   const [first] = task.list === ACTIVE ? sessionsOf(task, today) : []
   return !!first && first.day > today
}

const PART = 45
const STEP = 15
/** Spreads what's left over the emptiest days. loads: { day: minutes of other tasks } */
export function suggestPlan(task, days, loads, today) {
   let left = minutesOpen(task)
   const part = Math.max(PART, Math.ceil(left / days.length / STEP) * STEP)
   const plan = {}
   for (const day of [...days].sort((a, b) => loads[a] - loads[b] || (a < b ? -1 : 1))) {
      const minutes = Math.min(part, left)
      if (minutes > 0) plan[day] = minutes + (day === today ? workedOn(task, today) : 0)
      left -= minutes
   }
   return plan
}

/** The task as it counts on one day: tracked = only that day, planned = that day's session,
 * else what was left that morning and has no other day.
 * A finished one has nothing left, its earlier days already count there. */
export function onDay(task, day) {
   const before = secondsBefore(task, day)
   const sessions = task.list === ACTIVE ? sessionsOf(task, logicalDayKey(new Date(day), 0)) : []
   if (before < 60 && !sessions.length) return task

   let time = task.time
   if (before >= 60) {
      const left = task.list === DONE ? 0 : Math.max(minutesToSeconds(parseInt(time) || 0) - before, 0)
      time = time && Math.ceil(left / 60)
   }
   if (sessions.length) {
      const isToday = dayKeyToString(sessions[0].day) === day
      time = isToday ? sessions[0].minutes : Math.max((parseInt(time) || 0) - sumSessions(sessions), 0)
   }
   return { ...task, trackedTime: (task.trackedTime || 0) - before, time }
}

/** Today as the task row and the timer sound see it. Once the time without a day is used up, more work
 * comes off the later sessions, so the whole task is the goal again. A part planned for today stays one. */
export function goalToday(task) {
   const [today] = onTheirDay([task])
   const isUsedUp = minutesToSeconds(parseInt(today.time) || 0) <= (today.trackedTime || 0)
   if (!isUsedUp || sessionsOf(task)[0]?.day === todayKey()) return today
   return onTheirDay([{ ...task, dayPlan: undefined }])[0]
}

/** onDay for a whole list: finished tasks on their finish day, the rest today. */
export function onTheirDay(tasks, now = Date.now()) {
   const { rolloverHour } = loadSettings()
   const dayOf = (date) => logicalDayString(new Date(date), rolloverHour)
   const today = dayOf(now)
   return tasks.map(t => onDay(t, t.list === DONE && t.finishedTimestamp ? dayOf(t.finishedTimestamp) : today))
}
