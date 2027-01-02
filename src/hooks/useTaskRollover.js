import useDayActions from './useDayActions'
import useFullDayNote from './useFullDayNote'
import { loadSettings } from '../utils/settings'
import { ACTIVE, BACKLOG, DONE, NEXTUP, NEXTWEEK } from '../utils/constants'
import { applyListChange, countUnfinishedHabits } from '../utils/taskTransitions'
import { isRecurring, nextOccurrence, hasOpenOccurrence, reviveOrphanedHabits, nextDueDay, rhythmOf, resumeDueHabits } from '../utils/recurring'
import { logicalDayKey, addDays } from '../utils/rollover'
import { waitsForSession } from '../utils/dayPlan'
import { withoutBlocksOnly } from '../utils/blocks'
import { clearStalePins } from '../utils/pins'
import { planNextUp, isNextUp } from '../utils/nextUpLimit'
import { returnSoftDated, advanceDated } from '../utils/softDates'

// Applies day rollover effects to tasks, gated by their own settings
function useTaskRollover(taskList, setTaskList, blocksOnlyProjects) {
  const { heldBackCount, noteFullDay, closeFullDayNote } = useFullDayNote()
  // Next Up fills the day list up to the limit, unfinished tasks count too. Gated by rolloverActive setting
  const promoteNextUpTasks = () => {
    const { rolloverActive, rolloverHour, nextUpLimitMode, nextUpLimit } = loadSettings()
    if (!rolloverActive) return
    const today = logicalDayKey(new Date(), rolloverHour)
    setTaskList(currentTaskList => {
      // blocks-only project tasks stay in Next Up until a block takes them
      const { dayOf } = planNextUp(withoutBlocksOnly(currentTaskList, blocksOnlyProjects), { mode: nextUpLimitMode, limit: nextUpLimit }, today, { countLeftover: true })
      // habits parked in Next Up come along outside the limit, dated ones wait for activateDueTasks
      const toPromote = currentTaskList.filter(t => isNextUp(t)
        && (isRecurring(t) ? !t.backlog?.activationDate : dayOf.get(t.id) === today))
      if (toPromote.length === 0) return currentTaskList
      const rest = currentTaskList.filter(t => !toPromote.includes(t))
      const promoted = toPromote.map(t => applyListChange(t, ACTIVE, { newDay: true }))
      return [...rest, ...promoted]
    })
  }
  // Habits still open from before count as postponed, off by default
  const countOpenHabits = () => {
    if (loadSettings().countUnfinishedHabits) setTaskList(countUnfinishedHabits)
  }

  // Copy finished habits: due ones go active, the rest wait in the backlog for their day
  const copyRecurringTasks = () => {
    const { rolloverHour } = loadSettings()
    const today = logicalDayKey(new Date(), rolloverHour)
    setTaskList(currentTaskList => {
      // latest finished task per habit, its day decides when the next one is due
      const latest = new Map()
      for (const task of currentTaskList) {
        if (task.list !== DONE || !isRecurring(task)) continue
        const habitId = task.recurring.id
        if (hasOpenOccurrence(currentTaskList, habitId)) continue
        const prev = latest.get(habitId)
        if (!prev || new Date(task.finishedTimestamp) > new Date(prev.finishedTimestamp)) latest.set(habitId, task)
      }

      const copies = [...latest.values()].map(task => {
        const doneDay = task.finishedTimestamp ? logicalDayKey(new Date(task.finishedTimestamp), rolloverHour) : addDays(today, -1)
        const due = nextDueDay(rhythmOf(task.recurring), doneDay)
        return due <= today
          ? nextOccurrence(task, { list: ACTIVE })
          : nextOccurrence(task, { list: BACKLOG, bucket: NEXTWEEK, activationDate: due })
      })

      if (copies.length === 0) return currentTaskList
      return [...currentTaskList, ...copies]
    })
  }

  // Backlog tasks whose activation day has come move to the day list
  const activateDueTasks = () => {
    const today = logicalDayKey(new Date(), loadSettings().rolloverHour)
    setTaskList(currentTaskList => {
      const isDue = t => t.list === BACKLOG && t.backlog?.activationDate && t.backlog.activationDate <= today
      const due = currentTaskList.filter(isDue)
      if (due.length === 0) return currentTaskList
      const rest = currentTaskList.filter(t => !isDue(t))
      return [...rest, ...due.map(t => applyListChange(t, ACTIVE, { newDay: true }))]
    })
  }

  // Spread tasks without a session today wait for their next one
  const parkPlannedTasks = () => {
    const today = logicalDayKey(new Date(), loadSettings().rolloverHour)
    setTaskList(currentTaskList => {
      const waiting = currentTaskList.filter(t => waitsForSession(t, today))
      if (waiting.length === 0) return currentTaskList
      return [
        ...waiting.map(t => applyListChange(t, BACKLOG, { bucket: NEXTUP, planned: true })),
        ...currentTaskList.filter(t => !waiting.includes(t)),
      ]
    })
  }

  // Delete finished tasks if autoDeleteFinished is enabled, revive orphaned habits
  const deleteFinishedTasksOnRollover = () => {
    if (!loadSettings().autoDeleteFinished) return
    setTaskList(currentTaskList => {
      const kept = currentTaskList.filter(t => t.list !== DONE)
      const removed = currentTaskList.filter(t => t.list === DONE)
      return [...kept, ...reviveOrphanedHabits(kept, removed, { list: BACKLOG, bucket: NEXTUP })]
    })
  }

  // Dated tasks move a bucket closer as their day approaches
  const advanceDatedTasks = () => {
    const { rolloverHour, nextUpAheadDays, nextWeekAheadDays } = loadSettings()
    const today = logicalDayKey(new Date(), rolloverHour)
    setTaskList(currentTaskList => advanceDated(currentTaskList, today, { nextUpDays: nextUpAheadDays, nextWeekDays: nextWeekAheadDays }))
  }

  // Next Week tasks whose soft date has come rejoin Next Up at the end
  const returnSoftDatedTasks = () => {
    const today = logicalDayKey(new Date(), loadSettings().rolloverHour)
    setTaskList(currentTaskList => returnSoftDated(currentTaskList, today))
  }

  // Paused habits with a "back on" day return on their own
  const resumePausedHabits = () => {
    const { rolloverHour } = loadSettings()
    const today = logicalDayKey(new Date(), rolloverHour)
    setTaskList(currentTaskList => resumeDueHabits(currentTaskList, today, rolloverHour))
  }

  // Expired pins are removed, the old time moves into the notes
  const clearExpiredPins = () => {
    setTaskList(currentTaskList => clearStalePins(currentTaskList, Date.now()))
  }

  const dayActions = useDayActions({
    // Order matters: copy before delete so source tasks exist for copying
    // counting first, so habits that only come in now stay out
    // returning after promoting: a task back from Next Week waits in Next Up for planning first
    onRollover: () => { noteFullDay(taskList, blocksOnlyProjects); countOpenHabits(); advanceDatedTasks(); promoteNextUpTasks(); activateDueTasks(); parkPlannedTasks(); returnSoftDatedTasks(); resumePausedHabits(); copyRecurringTasks(); deleteFinishedTasksOnRollover(); clearExpiredPins(); }
  })
  return { ...dayActions, heldBackCount, closeFullDayNote }
}

export default useTaskRollover
