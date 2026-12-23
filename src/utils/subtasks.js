import { getOpenCopies } from '../hooks/useTaskCopy'
import { CHECKED, UNCHECKED } from './constants'
import { newTaskId } from './taskId'
import { addTrackedToday } from './trackedByDay'

/** task.subtasks: [{ id, label, time, done, trackedTime? }], time in minutes (null when it has none),
 * trackedTime in seconds. task.runningSubtaskId only counts while the task's timer runs. */

// id of the time that belongs to no subtask, see timeSections
export const GENERAL = 'general'

// 'sketch 30m' → label + minutes, also '30 min', '1h', '1,5h'
export function parseSubtask(text, done = false) {
   const [, label, amount, unit] = text.trim().match(/^(.*?)(?:\s+(\d+(?:[.,]\d+)?)\s*(m|min|h))?$/i)
   const minutes = amount && Math.round(parseFloat(amount.replace(',', '.')) * (unit.toLowerCase() === 'h' ? 60 : 1))
   return { id: newTaskId(), label, time: minutes || null, done }
}

const BOX = new RegExp(`^\\s*(${UNCHECKED}|${CHECKED}|\\[\\s?\\])\\s*(\\S.*)$`, 'u')
const fromLine = (line) => {
   const match = line.match(BOX)
   return match && parseSubtask(match[2], match[1] === CHECKED)
}

export const countCheckboxes = (notes) => (notes || '').split('\n').filter(line => BOX.test(line)).length

const EMPTY_BOX = `${UNCHECKED} `
const isEmptyBox = (line) => line.trim() === UNCHECKED

/** Notes with an empty checkbox at the end, ready to type into. */
export function withEmptyBox(notes = '') {
   const text = withoutEmptyBoxes(notes)
   return text + (text && !text.endsWith('\n') ? '\n' : '') + EMPTY_BOX
}
export const withoutEmptyBoxes = (notes = '') =>
   notes.split('\n').some(isEmptyBox) ? notes.split('\n').filter(line => !isEmptyBox(line)).join('\n') : notes

/** All checkboxes of the notes as subtasks, and the notes without them. */
export function extractCheckboxes(notes) {
   const lines = withoutEmptyBoxes(notes).split('\n')
   return {
      subtasks: lines.map(fromLine).filter(Boolean),
      notes: lines.filter(line => !BOX.test(line)).join('\n').trim(),
   }
}

/** The open checkbox line under the cursor as a subtask, null when there's none.
 * An empty box stays in its place, so the next one can be typed right away. */
export function takeCheckboxLine(notes, cursor) {
   const lineStart = notes.lastIndexOf('\n', cursor - 1) + 1
   const nextBreak = notes.indexOf('\n', lineStart)
   const lineEnd = nextBreak === -1 ? notes.length : nextBreak
   const subtask = fromLine(notes.slice(lineStart, lineEnd))
   if (!subtask || subtask.done) return null
   return {
      subtask,
      notes: notes.slice(0, lineStart) + EMPTY_BOX + notes.slice(lineEnd),
      cursor: lineStart + EMPTY_BOX.length,
   }
}

const sumTimes = (subtasks = []) => subtasks.reduce((sum, s) => sum + (s.time || 0), 0)
export const subtaskMinutes = (task) => sumTimes(task.subtasks)

/** Subtask a plain "play" on the task starts: the last one worked on, else the first open one.
 * null = the time only counts for the task. */
export function subtaskToStart(task, playStartsSubtask) {
   if (!playStartsSubtask) return null
   const open = task?.subtasks?.filter(s => !s.done) ?? []
   return (open.find(s => s.id === task.runningSubtaskId) ?? open[0])?.id ?? null
}

/** Where the timer goes when a running subtask gets ticked: the next open one below, else the first. */
export function subtaskAfter(subtasks, id) {
   const open = (s) => !s.done && s.id !== id
   const below = subtasks.slice(subtasks.findIndex(s => s.id === id) + 1)
   return (below.find(open) ?? subtasks.find(open))?.id ?? null
}

/** Worked time of a task in parts: [{ id, label, seconds, estimated? }].
 * runningSeconds: what's still in the running timer, 0 when it's off. */
export function timeSections(task, runningSeconds = 0) {
   const { subtasks = [], trackedTime = 0, runningSubtaskId } = task
   const total = trackedTime + runningSeconds
   const secondsOf = (s) => (s.trackedTime || 0) + (s.id === runningSubtaskId ? runningSeconds : 0)
   const inSubtasks = subtasks.reduce((sum, s) => sum + secondsOf(s), 0)
   // the task's own time wins when it was lowered by hand, or belongs to a copy
   const scale = inSubtasks > total ? total / inSubtasks : 1
   const general = Math.max(total - inSubtasks, 0)

   // ticked without timer time counts as planned, but general time may already cover it
   let covered = general
   const sections = subtasks.map(({ id, label, time, done, ...rest }) => {
      const seconds = secondsOf({ id, ...rest }) * scale
      if (seconds > 0 || !done) return { id, label, seconds }
      const planned = (time || 0) * 60
      const left = Math.max(planned - covered, 0)
      covered = Math.max(covered - planned, 0)
      return { id, label, seconds: left, estimated: true }
   })
   return [...sections, { id: GENERAL, label: 'general', seconds: general }]
      // a few general seconds, e.g. from switching, would only be noise
      .filter(s => s.id === GENERAL ? s.seconds >= 60 : s.seconds > 0)
}

export const withoutTracked = (subtasks) => subtasks?.map(s => ({ ...s, trackedTime: undefined }))
// a new round: no ticks, no tracked time
export const untickAll = (subtasks) => withoutTracked(subtasks)?.map(s => ({ ...s, done: false }))

// copies share their subtasks but not their time, so they stay out unless switched on by hand
export const isTimeSynced = (task, syncDefault) => task.syncTime ?? (syncDefault && !task.noteSynch)

/** Planned time = sum of the subtasks. ownTime remembers what was planned before. */
export function withSyncedTime(task, syncDefault) {
   if (!isTimeSynced(task, syncDefault)) return task
   const sum = subtaskMinutes(task)
   if (sum > 0) return { ...task, time: sum, ownTime: task.ownTime ?? task.time }
   return withOwnTime(task)
}

const withOwnTime = (task) => ({ ...task, time: task.ownTime ?? task.time, ownTime: undefined })

export const setTimeSync = (task, on) => on
   ? withSyncedTime({ ...task, syncTime: true })
   : withOwnTime({ ...task, syncTime: false })

// typing a planned time by hand wins over the subtasks
export const setPlannedTime = (task, time, syncDefault) =>
   isTimeSynced(task, syncDefault) && subtaskMinutes(task) > 0
      ? { ...task, time, syncTime: false, ownTime: undefined }
      : { ...task, time }

const synchingCopyIds = (task, taskList) =>
   new Set(task.noteSynch ? getOpenCopies(task.label, taskList).map(c => c.id) : [])

/** Books timer seconds on the running subtask, copies get it too or they'd overwrite it later. */
export function trackSubtask(taskList, taskId, seconds) {
   const task = taskList.find(t => t.id === taskId)
   if (!task?.runningSubtaskId || !task.subtasks) return taskList
   const subtasks = task.subtasks.map(s => s.id === task.runningSubtaskId
      ? { ...s, trackedTime: (s.trackedTime || 0) + seconds } : s)
   const copyIds = synchingCopyIds(task, taskList)
   return taskList.map(t => t.id === taskId || copyIds.has(t.id) ? { ...t, subtasks } : t)
}

/** Sets a subtask's tracked seconds by hand, the difference counts for the task too (booked on today). */
export function setSubtaskTracked(taskList, taskId, subtaskId, seconds, now, rolloverHour) {
   const task = taskList.find(t => t.id === taskId)
   const subtask = task?.subtasks?.find(s => s.id === subtaskId)
   if (!subtask) return taskList
   const delta = seconds - (subtask.trackedTime || 0)
   const subtasks = task.subtasks.map(s => s.id === subtaskId ? { ...s, trackedTime: seconds } : s)
   const copyIds = synchingCopyIds(task, taskList)
   return taskList.map(t => {
      if (t.id === taskId) {
         return addTrackedToday({ ...t, subtasks, trackedTime: Math.max((t.trackedTime || 0) + delta, 0) }, delta, now, rolloverHour)
      }
      return copyIds.has(t.id) ? { ...t, subtasks } : t
   })
}

export const openSubtasks = (task) => (task?.subtasks ?? []).filter(s => !s.done)

/** Changes the subtasks, and notes if given, on the task and on its synching copies.
 * update: (subtasks) => subtasks, so timer seconds booked a moment earlier aren't lost. */
export function applySubtasks(taskList, id, { update, notes }, syncDefault) {
   const task = taskList.find(t => t.id === id)
   if (!task) return taskList
   const subtasks = update(task.subtasks ?? [])
   const copyIds = synchingCopyIds(task, taskList)
   const shared = { subtasks, ...(notes === undefined ? {} : { notes }) }
   return taskList.map(t => t.id === id ? withSyncedTime({ ...t, ...shared }, syncDefault)
      : copyIds.has(t.id) ? { ...t, ...shared } : t)
}
