import useDayActions from './useDayActions'
import { loadSettings } from '../utils/settings'
import { ACTIVE, BACKLOG, DONE, NEXTUP, NEXTWEEK } from '../utils/constants'
import { applyListChange } from '../utils/taskTransitions'
import { isRecurring, nextOccurrence, hasOpenOccurrence, reviveOrphanedHabits, nextDueDay, rhythmOf } from '../utils/recurring'
import { logicalDayKey, addDays } from '../utils/rollover'
import { clearStalePins } from '../utils/pins'
import { planNextUp, isNextUp } from '../utils/nextUpLimit'

// Applies day rollover effects to tasks, gated by their own settings
function useTaskRollover(setTaskList) {
  // Promote nextUp to active up to the Next Up limit, gated by rolloverActive setting
  const promoteNextUpTasks = () => {
    const { rolloverActive, rolloverHour, nextUpLimitMode, nextUpLimit } = loadSettings()
    if (!rolloverActive) return
    const today = logicalDayKey(new Date(), rolloverHour)
    setTaskList(currentTaskList => {
      const { dayOf } = planNextUp(currentTaskList, { mode: nextUpLimitMode, limit: nextUpLimit }, today)
      // habits parked in Next Up always come along, they don't count toward the limit
      const toPromote = currentTaskList.filter(t => isNextUp(t) && (isRecurring(t) || dayOf.get(t.id) === today))
      if (toPromote.length === 0) return currentTaskList
      const rest = currentTaskList.filter(t => !toPromote.includes(t))
      const promoted = toPromote.map(t => applyListChange(t, ACTIVE))
      return [...rest, ...promoted]
    })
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
      return [...rest, ...due.map(t => applyListChange(t, ACTIVE))]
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

  // Expired pins are removed, the old time moves into the notes
  const clearExpiredPins = () => {
    setTaskList(currentTaskList => clearStalePins(currentTaskList, Date.now()))
  }

  return useDayActions({
    // Order matters: copy before delete so source tasks exist for copying
    onRollover: () => { promoteNextUpTasks(); activateDueTasks(); copyRecurringTasks(); deleteFinishedTasksOnRollover(); clearExpiredPins(); }
  })
}

export default useTaskRollover
