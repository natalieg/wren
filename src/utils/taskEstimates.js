import { ACTIVE, BACKLOG, DONE, NEXTUP } from './constants'
import { minutesToSeconds } from './formatTime'
import { onTheirDay, tickedToday } from './dayPlan'
import { tickedSeconds } from './subtasks'
import { pinStartToday } from './pins'
import { isBlock, activeBlockIds, blockIdOf, blockStats } from './blocks'

// baseTime is either [startedAt], [last finished task], or [new task created time]
// if no tasks are active.
// guard against legacy finished tasks with no/invalid finishedTimestamp — one NaN
// here would poison the whole Math.max, breaking every estimate
function baseTimeOf(taskList, startedAt, newActionTime, bufferMs) {
   const validFinishedTimestamps = taskList
      .filter(t => t.list === DONE)
      .map(t => new Date(t.finishedTimestamp).getTime())
      .filter(time => !isNaN(time))
      .map(time => time + bufferMs)
   return Math.max(startedAt.getTime(), ...validFinishedTimestamps, newActionTime)
}

function estimateFinishTime(task, runningTime, { runningTaskId, trackedSeconds, now, todayOf }) {
   const isRunning = task.id === runningTaskId
   // only today's part counts, see utils/dayPlan
   const { trackedTime, time } = todayOf.get(task.id) ?? task
   const running = isRunning ? trackedSeconds : 0
   const trackedOrElapsed = (trackedTime || 0) + running + tickedToday(task, running)
   const estimateSeconds = minutesToSeconds(time)
   const isOverEstimate = trackedOrElapsed > estimateSeconds
   // a running task that already blew its budget can only finish now, never in the past
   if (isOverEstimate && isRunning) return now
   const remaining = isOverEstimate ? 0 : estimateSeconds - trackedOrElapsed
   return (isRunning ? now : runningTime) + remaining * 1000
}

// sorts running task to the front LATER should be changable in user settings
function sortActiveTasks(activeTasks, runningTaskId) {
   const runningTask = activeTasks.find(t => t.id === runningTaskId)
   if (!runningTask) return activeTasks
   return [runningTask, ...activeTasks.filter(t => t.id !== runningTaskId)]
}

const MINUTE = 60 * 1000

// a block reserves its remaining duration, or longer when its tasks need more; its tasks
// cascade inside it, starting now while anything in it is running
function scheduleBlock(block, members, cursor, ctx) {
   const { trackedSeconds, isBusy } = blockStats(block, ctx.taskList, ctx)
   const start = isBusy ? ctx.now : cursor
   let inner = start
   const list = sortActiveTasks(members, ctx.runningTaskId).map(task => {
      inner = estimateFinishTime(task, inner, ctx)
      return { ...task, estimate: new Date(inner) }
   })
   const budgetLeft = Math.max(minutesToSeconds(parseInt(block.time) || 0) - trackedSeconds, 0) * 1000
   const end = Math.max(inner, start + budgetLeft)
   return { end, list: [{ ...block, estimate: new Date(end) }, ...list] }
}

/** Flexible tasks keep their order and cascade; pinned tasks sit at their fixed time.
 * A flexible task that would run past the next pin goes behind it. The running task
 * is never bumped, so a pin it overruns gets flagged as a conflict instead.
 * A block schedules as one unit with its tasks inside; pins inside a block are ignored. */
function scheduleActiveTasks(activeTasks, baseTime, ctx) {
   const blockIds = activeBlockIds(activeTasks)
   const members = (blockId) => activeTasks.filter(t => blockIdOf(t, blockIds) === blockId)
   const topLevel = activeTasks.filter(t => !blockIdOf(t, blockIds))
   // something running inside a block pulls the whole block to the front
   const running = activeTasks.find(t => t.id === ctx.runningTaskId)
   const runningTopId = (running && blockIdOf(running, blockIds)) || ctx.runningTaskId

   const sorted = sortActiveTasks(topLevel, runningTopId)
   const starts = new Map(sorted.map(t => [t.id, isBlock(t) ? null : pinStartToday(t, ctx.now)]))
   const startOf = (task) => starts.get(task.id)
   // a running pin is already happening, it schedules like any running task
   const isPin = (t) => t.id !== runningTopId && startOf(t) !== null
   const pins = sorted.filter(isPin).sort((a, b) => startOf(a) - startOf(b))
   const flexible = sorted.filter(t => !isPin(t))
   const finishOf = (task, at) => isBlock(task)
      ? scheduleBlock(task, members(task.id), at, ctx).end
      : estimateFinishTime(task, at, ctx)

   let cursor = baseTime
   const list = []
   const placePin = (pin) => {
      const start = startOf(pin)
      const estimate = estimateFinishTime(pin, Math.max(cursor, start), ctx)
      list.push({
         ...pin, pinned: true, pinnedAt: new Date(start), estimate: new Date(estimate),
         freeMinutesBefore: Math.max(Math.floor((start - cursor) / MINUTE), 0),
         pinConflict: cursor > start,
      })
      cursor = estimate + ctx.bufferMs
   }

   for (const task of flexible) {
      const isRunning = task.id === runningTopId
      while (pins.length && !isRunning && finishOf(task, cursor) > startOf(pins[0])) {
         placePin(pins.shift())
      }
      if (isBlock(task)) {
         const block = scheduleBlock(task, members(task.id), cursor, ctx)
         list.push(...block.list)
         cursor = block.end + ctx.bufferMs
         continue
      }
      const estimate = estimateFinishTime(task, cursor, ctx)
      list.push({ ...task, estimate: new Date(estimate) })
      cursor = estimate + ctx.bufferMs
   }
   pins.forEach(placePin)

   return { runningTime: cursor, list }
}

/** The cascading finish times: each active task starts where the one above it ends.
 * Pure — `now` is passed in rather than read, so this is testable without fake timers
 * and the render-purity lint only has to be answered once, at the call site. */
// active + nextUp tasks with their estimate timestamps attached
// bufferMinutes: breather after every top-level task and after the last finished one (not inside blocks)
export default function calculateEstimates({ taskList, startedAt, newActionTime, runningTaskId, trackedSeconds, now, bufferMinutes = 0 }) {
   const bufferMs = bufferMinutes * MINUTE
   const baseTime = baseTimeOf(taskList, startedAt, newActionTime, bufferMs)
   const activeTasks = taskList.filter(t => t.list === ACTIVE)

   const todayOf = new Map(onTheirDay(activeTasks, now).map(t => [t.id, t]))
   const openTasksResult = scheduleActiveTasks(activeTasks, baseTime, { todayOf, runningTaskId, trackedSeconds, now, taskList, bufferMs })

   // 'possibleEstimate' anchors after the last active task's estimate, or after now if
   // that already passed. 'nextUp' bucket only — mirrors the old parked-tasks list
   // shown inline on the Tasklist page
   const nextUpTasks = taskList
      .filter(t => t.list === BACKLOG && (t.backlog?.bucket ?? NEXTUP) === NEXTUP)
      .map(task => {
         const remaining = Math.max(minutesToSeconds(task.time) - (task.trackedTime || 0) - tickedSeconds(task), 0)
         const sourceTime = Math.max(openTasksResult.runningTime, now)
         return { ...task, possibleEstimate: new Date(sourceTime + remaining * 1000) }
      })

   return { openTasks: openTasksResult.list, nextUpTasks }
}
