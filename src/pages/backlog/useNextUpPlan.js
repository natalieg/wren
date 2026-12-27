import useSettingsContext from '../../hooks/useSettingsContext'
import { logicalDayKey, addDays } from '../../utils/rollover'
import { splitNextUp, isNextUp } from '../../utils/nextUpLimit'
import { BACKLOG, NEXTUP } from '../../utils/constants'
import { isRecurring } from '../../utils/recurring'
import { closerBucket } from '../../utils/softDates'
import { bucketOptions } from '../../utils/buckets'
import useMoveNotice from './useMoveNotice'

const NEXTUP_GROUP = `${BACKLOG}:${NEXTUP}`

// Next Up plan for the Backlog page: limit settings, tomorrow's split, and how a drop lands
export default function useNextUpPlan(taskList, backlogTasks, taskActions) {
   const { settings, updateSetting } = useSettingsContext()
   const [notice, setNotice] = useMoveNotice()
   const mode = settings.nextUpLimitMode
   const limit = settings.nextUpLimit
   const showHabits = settings.backlogShowHabits
   const today = logicalDayKey(new Date(), settings.rolloverHour)
   const tomorrow = addDays(today, 1)
   const plan = splitNextUp(taskList, { mode, limit }, tomorrow)

   // hidden habits still come tomorrow, the box only counts them
   const shown = (t) => showHabits || !isRecurring(t)
   const coming = plan.coming.filter(shown)
   const waiting = plan.waiting.filter(shown)
   const hiddenHabits = plan.coming.length - coming.length
   const shownIds = [...coming, ...waiting].map(t => t.id)

   const setLimit = (nextMode, nextLimit) => {
      updateSetting('nextUpLimitMode', nextMode)
      updateSetting('nextUpLimit', nextLimit)
   }
   const toggleHabits = () => updateSetting('backlogShowHabits', !showHabits)

   const find = (id) => backlogTasks.find(t => t.id === id)
   const dateOf = (t) => t?.backlog?.activationDate ?? null
   const inNextUp = (overId) => overId === NEXTUP_GROUP || shownIds.includes(overId)
   const inBox = (id) => coming.some(t => t.id === id)
   const isUndatedRow = (id) => waiting.some(t => t.id === id && !dateOf(t))

   // a dated task or a habit dropped in Next Up takes that spot's day, the bare list means its last day
   const dropDateFor = (activeId, overId) => {
      const active = find(activeId)
      if (!active || (!dateOf(active) && !isRecurring(active)) || !inNextUp(overId)) return null
      if (inBox(activeId) && inBox(overId)) return null
      const over = find(overId)
      const day = !over ? plan.lastDay : dateOf(over) ?? plan.dayOf.get(over.id) ?? tomorrow
      return day === (dateOf(active) ?? tomorrow) ? null : day
   }

   const reorder = (activeId, overId) => {
      const active = find(activeId)
      if (!active || !isNextUp(active) || !inNextUp(overId)) return taskActions.reorderTaskList(activeId, overId)
      const habit = isRecurring(active)
      // inside the box only the order changes, it's the order of tomorrow's day list
      if (inBox(activeId) && inBox(overId)) {
         return taskActions.reorderNextUpShown(coming.map(t => t.id), activeId, overId, { anyDate: true })
      }
      // into the box = planned for tomorrow, even over the limit (a habit just comes)
      if (inBox(overId) && !inBox(activeId)) return taskActions.setActivationDate(activeId, habit ? null : tomorrow)
      // a task onto an undated waiting row = back into the forecast at that spot
      if (!habit && dateOf(active) && isUndatedRow(overId)) {
         taskActions.setActivationDate(activeId, null)
         return taskActions.reorderNextUpShown(shownIds, activeId, overId)
      }
      if (habit || dateOf(active)) {
         const day = dropDateFor(activeId, overId)
         if (day) taskActions.setActivationDate(activeId, day)
         return
      }
      taskActions.reorderNextUpShown(shownIds, activeId, overId)
   }

   // ↓ on an overfull box: drop the date and go first in line of the waiting ones
   const bumpToWaiting = (id) => {
      const firstUndated = waiting.find(t => !dateOf(t))
      taskActions.setActivationDate(id, null)
      taskActions.reorderNextUpShown(shownIds, id, firstUndated?.id ?? NEXTUP_GROUP, { before: true })
   }

   // ↓ on a habit: not tomorrow, it comes back the day after on its own
   const skipHabit = (id) => taskActions.setActivationDate(id, addDays(tomorrow, 1), { skip: true })

   // a date from the chip may move the task to a closer bucket, say where it went
   const horizons = { nextUpDays: settings.nextUpAheadDays, nextWeekDays: settings.nextWeekAheadDays }
   const setDate = (id, date) => {
      taskActions.setActivationDate(id, date)
      const task = find(id)
      const target = task && date && closerBucket({ ...task, backlog: { ...task.backlog, activationDate: date } }, today, horizons)
      if (target) setNotice(`${task.label} → ${bucketOptions.find(b => b.value === target).label}`)
   }

   return {
      ...plan, coming, waiting, hiddenHabits, showHabits, toggleHabits,
      mode, limit, setLimit, dayStyle: settings.backlogDayStyle, today, tomorrow, dropDateFor, reorder, bumpToWaiting, skipHabit, setDate, notice,
   }
}
