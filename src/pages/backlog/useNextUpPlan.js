import useSettingsContext from '../../hooks/useSettingsContext'
import { logicalDayKey, addDays } from '../../utils/rollover'
import { splitNextUp, isNextUp } from '../../utils/nextUpLimit'

// Next Up plan for the Backlog page: limit settings, tomorrow's split, and where a drop moves a date
export default function useNextUpPlan(backlogTasks, taskActions) {
   const { settings, updateSetting } = useSettingsContext()
   const mode = settings.nextUpLimitMode
   const limit = settings.nextUpLimit
   const today = logicalDayKey(new Date(), settings.rolloverHour)
   const tomorrow = addDays(today, 1)
   const plan = splitNextUp(backlogTasks, { mode, limit }, tomorrow)

   const setLimit = (nextMode, nextLimit) => {
      updateSetting('nextUpLimitMode', nextMode)
      updateSetting('nextUpLimit', nextLimit)
   }

   // a dated task dropped among Next Up rows takes that spot's day
   const dropDateFor = (activeId, overId) => {
      const active = backlogTasks.find(t => t.id === activeId)
      const over = backlogTasks.find(t => t.id === overId)
      if (!active?.backlog?.activationDate || !over || !isNextUp(over)) return null
      const day = plan.dayOf.get(over.id) ?? tomorrow
      return day === active.backlog.activationDate ? null : day
   }

   const reorder = (activeId, overId) => {
      const day = dropDateFor(activeId, overId)
      if (day) taskActions.setActivationDate(activeId, day)
      taskActions.reorderTaskList(activeId, overId)
   }

   return { ...plan, mode, limit, setLimit, today, tomorrow, dropDateFor, reorder }
}
