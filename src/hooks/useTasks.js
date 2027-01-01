import { useState, useEffect, useCallback } from 'react'
import useHistoryContext from './useHistoryContext'
import useTimeTracking from './useTimeTracking'
import useTaskRollover from './useTaskRollover'
import { DONE, ACTIVE, BACKLOG, NEXTUP } from '../utils/constants'
import reorderTasks, { groupKey, isGroupKey } from '../utils/reorderTasks'
import { applyListChange, entersAtEnd, entersAtStart, countDragPostpone, planTask } from '../utils/taskTransitions'
import calculateEstimates from '../utils/taskEstimates'
import { newTaskId } from '../utils/taskId'
import { newHabit, reviveOrphanedHabits, setHabitRhythm, patchHabit, carriesNotes, shiftHabitCount, endHabit, isResting, pauseHabit, retireHabit, resumeHabit, rescheduleHabit, endPause, setPauseUntil } from '../utils/recurring'
import { backfillEntry, doneDaysByHabit, habitEntriesOn } from '../utils/habitDays'
import { resetPostponed, restorePostponed } from '../utils/postponed'
import { logicalDayKey } from '../utils/rollover'
import { getNextCopyTitle, getPrevCopyIndex, getOpenCopies } from './useTaskCopy'
import useTimeAlert from './useTimeAlert'
import useStorageSync from './useStorageSync'
import { playFinishedSound } from '../utils/playSound'
import { loadSettings } from '../utils/settings'
import { addTrackedToday } from '../utils/trackedByDay'
import { withActivationDate, reorderNextUp } from '../utils/nextUpLimit'
import { withSoftDates, advanceDated } from '../utils/softDates'
import { applySubtasks, generalToSubtask, setPlannedTime, setSubtaskTracked, setTimeSync, subtaskToStart, untickAll, withoutTracked } from '../utils/subtasks'
import { withKnownSince } from '../utils/taskAge'
import { BLOCK, isBlock, activeBlockIds, releaseOpenMembers, adoptIntoBlock, waitsForBlock, leaveForeignBlock } from '../utils/blocks'

const NO_PROJECTS = new Set()

// migrates legacy active/done booleans to the single 'list' enum, once, on load
// later remove at some point when all legacy tasks are gone
function normalizeTask(t) {
   if (t.list) return t
   // old UI treated any falsy `active` as parked (t.active && !t.done), not just
   // literal false — tasks from before the `active` field existed (pre-2026-07-29)
   // have active: undefined and were shown as parked, so this must match that, not === false
   const list = t.done ? DONE : !t.active ? BACKLOG : ACTIVE
   const { active: _active, done: _done, ...rest } = t
   return {
      ...rest,
      list,
      ...(list === BACKLOG ? { backlog: { bucket: NEXTUP, activationDate: null } } : {})
   }
}

const logicalToday = () => logicalDayKey(new Date(), loadSettings().rolloverHour)

const parseTasks = (raw) => JSON.parse(raw).map(t => withKnownSince(normalizeTask(t)))

/** Composition root for everything task-shaped. The pieces that own their own state
 * or effects are their own hooks (tracking, rollover); the parts that are just
 * "tasks in, something out" are pure utils (transitions, estimates, reordering).
 * What stays here is the task list itself, CRUD, and the wiring between them. */
// blocksOnlyProjects: ids of projects whose day tasks only show inside a block
function useTasks({ blocksOnlyProjects = NO_PROJECTS, bufferMinutes = 0, nextUpDays = 3, nextWeekDays = 7 } = {}) {
   const { history, addToHistory, removeFromHistory } = useHistoryContext()
   const [editingTaskId, setEditingTaskId] = useState(null)
   const [taskList, setTaskList] = useState(() => {
      try {
         const savedTasks = localStorage.getItem('tasks')
         return savedTasks ? parseTasks(savedTasks) : []
      } catch (e) {
         console.error('Failed to load tasks from localStorage:', e)
         return []
      }
   })
   const [newActionTime, setNewActionTime] = useState(null)

   const {
      runningTaskId,
      trackedSeconds,
      startTracking: beginTracking,
      stopTracking,
      stopIfRunning,
   } = useTimeTracking(setTaskList)

   const { startedAt, resetStartedAt, heldBackCount, closeFullDayNote } = useTaskRollover(taskList, setTaskList, blocksOnlyProjects)
   useTimeAlert(taskList, runningTaskId, trackedSeconds)


   useStorageSync('tasks', taskList, setTaskList, parseTasks)
   // one place for bucket dates: dated tasks move closer, undated Next Week ones get a soft date
   useEffect(() => {
      const { rolloverHour, nextWeekMode } = loadSettings()
      const today = logicalDayKey(new Date(), rolloverHour)
      setTaskList(current => withSoftDates(advanceDated(current, today, { nextUpDays, nextWeekDays }), today, nextWeekMode))
   }, [taskList, nextUpDays, nextWeekDays])

   // moves a task to a different list, applying the transition and cleaning up
   const moveTaskToList = (id, target, opts = {}) => {
      const task = taskList.find(t => t.id === id)
      if (!task || task.list === target) return
      // a block lives on the day list only, it never parks
      if (isBlock(task) && target === BACKLOG) return
      let next = applyListChange(task, target, opts)
      if (opts.tickAll) next = { ...next, subtasks: next.subtasks?.map(s => ({ ...s, done: true })) }
      // un-finishing into a block that's gone makes it a plain task again
      if (next.blockId && !isBlock(next) && !activeBlockIds(taskList).has(next.blockId)) {
         next = { ...next, blockId: undefined }
      }

      if (task.list === DONE) removeFromHistory(id)
      if (target === DONE) {
         // seconds still in the running timer reach the task on the flush below, too late for the history
         const seconds = id === runningTaskId ? trackedSeconds : 0
         const entry = addTrackedToday({ ...next, trackedTime: (next.trackedTime || 0) + seconds },
            seconds, Date.now(), loadSettings().rolloverHour)
         // a block's history entry is only its general time, never its planned duration
         if (!isBlock(next)) addToHistory(entry)
         else if (entry.trackedTime >= 60) addToHistory({ ...entry, time: 0 })
         playFinishedSound()
      }

      setTaskList(currentTaskList => {
         const rest = currentTaskList.filter(t => t.id !== id)
         const moved = entersAtEnd(target) ? [...rest, next]
            : entersAtStart(target, task.list) || opts.restDay ? [next, ...rest]
               : currentTaskList.map(t => t.id === id ? next : t)
         // started or finished from the edit modal, that ends pause or retirement too
         if (isResting(task)) return endPause(moved, task.recurring?.id, logicalToday())
         // a finished block lets its open tasks go back onto the day list
         return isBlock(task) && target === DONE ? releaseOpenMembers(moved, id) : moved
      })

      // after setTaskList on purpose: the flush is a functional update and has to land
      // on top of the transition instead of being overwritten by it
      stopIfRunning(id)
   }

   // eslint-disable-next-line react-hooks/exhaustive-deps
   const updateActionTime = useCallback(() => {
      if (!taskList.some(t => t.list === ACTIVE)) {
         setNewActionTime(new Date())
      }
   })

   // un-finishing goes back to whichever list the task came from, falling back to active
   // for legacy tasks that never recorded one
   const toggleDone = (id) => {
      const task = taskList.find(t => t.id === id)
      if (!task) return
      if (task.list !== DONE) return moveTaskToList(id, DONE)
      const back = task.previousList === BACKLOG ? BACKLOG : ACTIVE
      moveTaskToList(id, back)
   }

   // parks a task to the backlog or pulls it back to active. Works on a finished task
   // too — moveTaskToList runs the done cleanup (timestamp, history) on the way out
   const toggleActive = (id) => {
      const task = taskList.find(t => t.id === id)
      if (!task) return
      moveTaskToList(id, task.list === ACTIVE ? BACKLOG : ACTIVE)
   }

   // enabling brings the whole open family into synch (flag + this task's current notes);
   // disabling only clears the flag, existing notes are left alone
   const toggleNoteSynch = (id) => {
      setTaskList(prev => {
         const task = prev.find(t => t.id === id)
         if (!task) return prev
         const synchingOn = !task.noteSynch
         const familyIds = new Set([id, ...getOpenCopies(task.label, prev).map(c => c.id)])
         return prev.map(t => familyIds.has(t.id)
            ? { ...t, noteSynch: synchingOn, ...(synchingOn ? { notes: task.notes, subtasks: task.subtasks } : {}) }
            : t)
      })
   }

   // changes: { update: (subtasks) => subtasks, notes? }, notes only when a line moved out of them
   const changeSubtasks = (id, changes) =>
      setTaskList(prev => applySubtasks(prev, id, changes, loadSettings().syncSubtaskTime))
   const setSubtaskTimeSync = (id, on) =>
      setTaskList(prev => prev.map(t => t.id === id ? setTimeSync(t, on) : t))

   // worked on but not finished: waits for its next session, without one at the top of Next Up
   const doneForToday = (id) => moveTaskToList(id, BACKLOG, { bucket: NEXTUP, restDay: logicalToday() })
   // plan: { 'YYYY-MM-DD': minutes }, see utils/dayPlan. Moves the task to or off today to match
   const setDayPlan = (id, plan) =>
      setTaskList(prev => planTask(prev, id, plan, logicalToday(), { isRunning: id === runningTaskId }))
   // still in the timer, not on the task yet
   const secondsRunningOn = (id) => id === runningTaskId ? trackedSeconds : 0
   const setSubtaskTime = (id, subtaskId, seconds) =>
      setTaskList(prev => setSubtaskTracked(prev, id, subtaskId, seconds, Date.now(), loadSettings().rolloverHour, secondsRunningOn(id)))
   const moveGeneralToSubtask = (id) => setTaskList(prev => generalToSubtask(prev, id, secondsRunningOn(id)))
   // ticks the open subtasks along with the task
   const finishWithSubtasks = (id) => {
      changeSubtasks(id, { update: list => list.map(s => ({ ...s, done: true })) }) // reaches synching copies
      moveTaskToList(id, DONE, { tickAll: true })
   }

   // fixed day a backlog task comes into the day list, null clears it
   const setActivationDate = (id, date, opts) => setTaskList(prev => withActivationDate(prev, id, date, opts))
   // Next Up drag in the order it's shown on the Backlog page, see utils/nextUpLimit
   const reorderNextUpShown = (shownIds, activeId, overId, opts) =>
      setTaskList(prev => reorderNextUp(prev, shownIds, activeId, overId, opts))
   // end of any drag, see TaskDndArea: day list → backlog counts as postponed, the way back takes it back
   const finishDrag = (id, fromList) => setTaskList(prev => countDragPostpone(prev, id, fromList))

   // starts tracking a task, moving it to active if it was parked.
   // Without a subtaskId the setting decides, null = general time on purpose
   const startTracking = (id, subtaskId) => {
      const picked = subtaskId !== undefined ? subtaskId
         : subtaskToStart(taskList.find(t => t.id === id), loadSettings().playStartsSubtask)
      moveTaskToList(id, ACTIVE)
      beginTracking(id, picked)
      setNewActionTime(new Date())
   }

   // options: { list, bucket } — used by Backlog to add tasks straight into 'backlog'/a bucket; atTop puts it first
   const handleAddTask = (label, time, { list = ACTIVE, bucket, project, blockId, atTop = false } = {}) => {
      if (!label?.trim()) return
      const newTask = { id: newTaskId(), label, time, list, createdAt: new Date().toISOString() }
      if (list === BACKLOG) {
         newTask.backlog = { bucket: bucket || NEXTUP, activationDate: null }
      }
      if (project) newTask.project = project
      if (blockId && list === ACTIVE) newTask.blockId = blockId
      setTaskList(atTop ? [newTask, ...taskList] : [...taskList, newTask])
      updateActionTime()
   }

   const handleAddHabit = (label, time, rhythm) => {
      if (!label?.trim()) return
      const habit = newHabit(label, time, rhythm, logicalToday())
      setTaskList(prev => [...prev, habit])
      updateActionTime()
   }

   // a time block, for a project or a free topic; a project's loose day tasks move in right away
   const handleAddBlock = (project, label, time, { atTop = false } = {}) => {
      if (!label?.trim() || !(time > 0)) return
      const block = { id: newTaskId(), kind: BLOCK, label, time, list: ACTIVE, createdAt: new Date().toISOString() }
      if (project) block.project = project
      setTaskList(prev => {
         const adopted = adoptIntoBlock(prev, block, { fromNextUp: false })
         return atTop ? [block, ...adopted] : [...adopted, block]
      })
      updateActionTime()
   }

   // pulls the project's loose day tasks and its next-up tasks into the block
   const fillBlock = (blockId) => {
      setTaskList(prev => {
         const block = prev.find(t => t.id === blockId)
         return block ? adoptIntoBlock(prev, block, { fromNextUp: true }) : prev
      })
   }

   const handleCopyTask = useCallback((id) => {
      const sourceTask = taskList.find(t => t.id === id)
      if (!sourceTask) return
      const copy = {
         ...sourceTask,
         label: getNextCopyTitle(sourceTask.label, taskList),
         id: newTaskId(),
         createdAt: new Date().toISOString(),
         knownSince: undefined,
         trackedTime: 0,
         trackedByDay: undefined,
         finishedTimestamp: undefined,
         runningTaskId: undefined,
         // a copy starts unplanned: no postponed count, no dates
         postponed: undefined,
         postponedOn: undefined,
         dayPlan: undefined,
         ...(sourceTask.backlog ? { backlog: { ...sourceTask.backlog, activationDate: null, softDate: null, restDay: undefined } } : {}),
         // copying a finished task means doing it again
         ...(sourceTask.list === DONE ? { list: ACTIVE, previousList: undefined, subtasks: untickAll(sourceTask.subtasks) }
            : sourceTask.noteSynch ? {} : { subtasks: withoutTracked(sourceTask.subtasks) }),
      }
      const copyIndex = getPrevCopyIndex(sourceTask.label, taskList)
      setTaskList(prev => {
         const next = [...prev]
         next.splice(copyIndex + 1, 0, copy) // insert below the last copy of the same base name
         return next
      })
      updateActionTime()
   }, [taskList, updateActionTime])

   const changeHabitRhythm = (habitId, rhythm) => {
      setTaskList(prev => setHabitRhythm(prev, habitId, rhythm, logicalToday()))
   }

   const resetHabitPostponed = (habitId) => setTaskList(prev => resetPostponed(prev, habitId))

   // rest: pauseHabit or retireHabit
   const putToRest = (rest) => (habitId) => {
      const running = taskList.find(t => t.id === runningTaskId)
      setTaskList(prev => rest(prev, habitId, logicalToday()))
      if (running?.recurring?.id === habitId) stopIfRunning(running.id)
      updateActionTime()
   }

   const handleResumeHabit = (habitId) => {
      setTaskList(prev => resumeHabit(prev, habitId, logicalToday(), loadSettings().rolloverHour))
      updateActionTime()
   }

   const handlePauseUntil = (habitId, date) => setTaskList(prev => setPauseUntil(prev, habitId, date))

   const toggleHabitNotes = (habitId) => {
      setTaskList(prev => {
         const task = prev.find(t => t.recurring?.id === habitId)
         return patchHabit(prev, habitId, { carryNotes: !carriesNotes(task?.recurring) })
      })
   }

   // ticks a past day afterwards, or unticks it again (only days ticked this way)
   const toggleHabitDay = (habitId, day) => {
      const { rolloverHour, postponedResetOnDone } = loadSettings()
      const existing = habitEntriesOn(history, habitId, day, rolloverHour)
      if (existing.some(t => !t.backfilled)) return // real finishes stay
      const before = [...(doneDaysByHabit(history, rolloverHour).get(habitId) ?? [])]
      // an older day than the last done one doesn't start anything over
      const resets = existing.length === 0 && postponedResetOnDone && before.every(d => d < day)
      if (existing.length > 0) {
         existing.forEach(t => removeFromHistory(t.id))
      } else {
         const tasks = taskList.filter(t => t.recurring?.id === habitId)
         const task = tasks.find(t => t.list !== DONE) ?? tasks[0]
         if (!task) return
         addToHistory(backfillEntry(task, day, newTaskId(), resets && task.list !== DONE ? task.postponed : undefined))
      }
      const after = existing.length > 0 ? before.filter(d => d !== day) : [...before, day]
      const isRunning = taskList.some(t => t.id === runningTaskId && t.recurring?.id === habitId)
      setTaskList(prev => {
         const shifted = shiftHabitCount(prev, habitId, existing.length > 0 ? -1 : 1)
         const counted = resets ? resetPostponed(shifted, habitId)
            : restorePostponed(shifted, habitId, existing[0]?.resetCount)
         return isRunning ? counted : rescheduleHabit(counted, habitId, before, after, logicalToday())
      })
      updateActionTime()
   }

   const handleFieldChange = (id, field, value) => {
      const { rolloverHour, syncSubtaskTime } = loadSettings()
      // a hand-edited trackedTime books the difference on today, so weekly numbers stay in sync
      const change = (t) => field === 'trackedTime'
         ? addTrackedToday({ ...t, trackedTime: value }, value - (t.trackedTime || 0), Date.now(), rolloverHour)
         : field === 'time' ? setPlannedTime(t, value, syncSubtaskTime)
         // recurrence switched off while resting: a plain task has to show up somewhere again
         : field === 'recurring' && !value?.active && isResting(t)
            ? applyListChange(endPause([{ ...t, recurring: value }], value?.id, logicalToday())[0], BACKLOG)
            : { ...t, [field]: value }
      setTaskList(prev => {
         const next = prev.map(t => t.id === id ? change(t) : t)
         if (field === 'project') return leaveForeignBlock(next, id)
         if (field !== 'notes' || value.length === 0) return next
         // handle note synch
         const task = next.find(t => t.id === id)
         if (!task.noteSynch) return next
         const copyIds = new Set(getOpenCopies(task.label, next).map(c => c.id))
         return next.map(t => copyIds.has(t.id) ? { ...t, notes: value } : t)
      })
      updateActionTime()
   }

   // stops tracking and deletes the task, reviving any orphaned habits if it was a recurring task
   const handleDeleteTask = (id) => {
      stopIfRunning(id)
      setTaskList(currentTaskList => {
         const task = currentTaskList.find(t => t.id === id)
         const kept = currentTaskList.filter(t => t.id !== id)
         if (!task) return currentTaskList
         // deleting a block keeps its tasks, they just lose the block
         if (isBlock(task)) return kept.map(t => t.blockId === id ? { ...t, blockId: undefined } : t)
         return [...kept, ...reviveOrphanedHabits(kept, [task], { list: BACKLOG, bucket: NEXTUP })]
      })
      updateActionTime()
   }

   // the confirmed delete: ends the whole habit, nothing gets revived
   const deleteHabit = (habitId) => {
      const running = taskList.find(t => t.id === runningTaskId)
      if (running?.recurring?.id === habitId) stopIfRunning(running.id)
      setTaskList(prev => endHabit(prev, habitId))
      updateActionTime()
   }

   const deleteAllFinishedTasks = () => {
      setTaskList(currentTaskList => {
         const kept = currentTaskList.filter(t => t.list !== DONE)
         const removed = currentTaskList.filter(t => t.list === DONE)
         return [...kept, ...reviveOrphanedHabits(kept, removed, { list: BACKLOG, bucket: NEXTUP })]
      })
   }

   // project deleted, user chose "delete tasks too" — habits still get revived, same rule as any other delete
   const deleteProjectTasks = (projectId) => {
      setTaskList(currentTaskList => {
         const kept = currentTaskList.filter(t => t.project !== projectId)
         // without the project, or a revived habit would point to the deleted one
         const removed = currentTaskList.filter(t => t.project === projectId).map(t => ({ ...t, project: undefined }))
         return [...kept, ...reviveOrphanedHabits(kept, removed, { list: BACKLOG, bucket: NEXTUP })]
      })
   }

   // project deleted, user chose "keep tasks without project" — tasks stay exactly where they are, just unlinked
   const unassignProjectTasks = (projectId) => {
      setTaskList(currentTaskList =>
         currentTaskList.map(t => t.project === projectId ? { ...t, project: undefined } : t)
      )
   }

   const moveAllTasksToNextUp = () => {
      //move all active tasks except if a task is currently running; blocks stay on the day
      // they go to the front of Next Up, in their day order
      setTaskList(currentTaskList => {
         const leaves = (t) => t.list === ACTIVE && t.id !== runningTaskId && !isBlock(t)
         const parked = currentTaskList.filter(leaves).map(t => applyListChange(t, BACKLOG, { bucket: NEXTUP }))
         return [...parked, ...currentTaskList.filter(t => !leaves(t))]
      })
      updateActionTime()
   }



   // manual reorder ahead of real drag & drop — moves one task to the end of the list
   const pushToBottom = (id) => {
      setTaskList(currentTaskList => {
         const task = currentTaskList.find(t => t.id === id)
         if (!task) return currentTaskList
         return [...currentTaskList.filter(t => t.id !== id), task]
      })
   }

   // counterpart to pushToBottom — moves one task to the start of the list
   const pushToTop = (id) => {
      setTaskList(currentTaskList => {
         const task = currentTaskList.find(t => t.id === id)
         if (!task) return currentTaskList
         return [task, ...currentTaskList.filter(t => t.id !== id)]
      })
   }

   // dropping on finished list finishes it; reorderTasks refuses the transition
   const reorderTaskList = (activeId, overId) => {
      const activeTask = taskList.find(t => t.id === activeId)
      const overTask = taskList.find(t => t.id === overId)
      // a drop lands on a row or on a bare list, so overId is a task id or a group key
      if (!activeTask || (!overTask && !isGroupKey(overId))) return

      const wasDone = activeTask.list === DONE
      const overIsDone = overTask ? overTask.list === DONE : overId === DONE
      if (wasDone !== overIsDone) {
         if (overIsDone) return moveTaskToList(activeId, DONE)
         // un-finishing restores previousList, which can be a different list than the one
         // it was dropped on — so place it afterwards, on the state the transition wrote
         toggleDone(activeId)
         setTaskList(currentTaskList => reorderTasks(currentTaskList, activeId, overId))
         return
      }
      setTaskList(currentTaskList => reorderTasks(currentTaskList, activeId, overId))
   }

   // mid-drag: opens a gap under cursor; same-list reordering on drop; no finishing on hover
   const moveTaskAcrossLists = (activeId, overId) => {
      const activeTask = taskList.find(t => t.id === activeId)
      const overTask = taskList.find(t => t.id === overId)
      if (!activeTask || (!overTask && !isGroupKey(overId))) return
      const overGroup = overTask ? groupKey(overTask) : overId
      if (activeTask.list === DONE || overGroup === DONE) return
      if (groupKey(activeTask) === overGroup) return
      setTaskList(currentTaskList => reorderTasks(currentTaskList, activeId, overId))
   }

   const taskActions = {
      toggleDone,
      toggleActive,
      toggleNoteSynch,
      changeSubtasks,
      setSubtaskTimeSync,
      doneForToday,
      setSubtaskTime,
      moveGeneralToSubtask,
      finishWithSubtasks,
      setDayPlan,
      setActivationDate,
      reorderNextUpShown,
      finishDrag,
      moveTaskToList,
      handleAddTask,
      handleAddBlock,
      fillBlock,
      handleCopyTask,
      onDelete: handleDeleteTask,
      deleteHabit,
      pauseHabit: putToRest(pauseHabit),
      retireHabit: putToRest(retireHabit),
      resumeHabit: handleResumeHabit,
      setPauseUntil: handlePauseUntil,
      handleFieldChange,
      changeHabitRhythm,
      resetHabitPostponed,
      handleAddHabit,
      toggleHabitNotes,
      toggleHabitDay,
      moveAllTasksToNextUp,
      deleteAllFinishedTasks,
      deleteProjectTasks,
      unassignProjectTasks,
      pushToBottom,
      pushToTop,
      reorderTaskList,
      moveTaskAcrossLists,
      startTracking,
      stopTracking,
      setEditingTaskId,
   }

   const finishedTasks = taskList.filter(t => t.list === DONE)
   // full backlog, ungrouped and without time estimates — Backlog page groups by .backlog.bucket itself
   const backlogTasks = taskList.filter(t => t.list === BACKLOG)

   // waiting tasks leave the cascade too, so they don't push the day's estimates; a running one stays
   const blockIds = activeBlockIds(taskList)
   const isWaiting = (t) => t.id !== runningTaskId && waitsForBlock(t, blockIds, blocksOnlyProjects)
   const waitingTasks = taskList.filter(isWaiting)

   const { openTasks, nextUpTasks } = calculateEstimates({
      taskList: taskList.filter(t => !isWaiting(t)), startedAt, newActionTime, runningTaskId, trackedSeconds, bufferMinutes,
      // eslint-disable-next-line react-hooks/purity -- display-only, never written to state
      now: Date.now(),
   })

   return {
      taskList, openTasks, nextUpTasks, waitingTasks, backlogTasks, finishedTasks, taskActions, blocksOnlyProjects,
      startedAt, resetStartedAt, heldBackCount, closeFullDayNote, updateActionTime, setNewActionTime, runningTaskId, trackedSeconds, editingTaskId,
   }
}

export default useTasks
