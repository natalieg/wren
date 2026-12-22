import useSettingsContext from '../../hooks/useSettingsContext'
import { logicalDayKey, addDays } from '../../utils/rollover'
import { splitNextUp, isNextUp } from '../../utils/nextUpLimit'
import { BACKLOG, NEXTUP } from '../../utils/constants'

const NEXTUP_GROUP = `${BACKLOG}:${NEXTUP}`

// Next Up plan for the Backlog page: limit settings, tomorrow's split, and how a drop lands
export default function useNextUpPlan(backlogTasks, taskActions) {
   const { settings, updateSetting } = useSettingsContext()
   const mode = settings.nextUpLimitMode
   const limit = settings.nextUpLimit
   const today = logicalDayKey(new Date(), settings.rolloverHour)
   const tomorrow = addDays(today, 1)
   const plan = splitNextUp(backlogTasks, { mode, limit }, tomorrow)
   const shownIds = [...plan.coming, ...plan.waiting].map(t => t.id)

   const setLimit = (nextMode, nextLimit) => {
      updateSetting('nextUpLimitMode', nextMode)
      updateSetting('nextUpLimit', nextLimit)
   }

   const inNextUp = (overId) => overId === NEXTUP_GROUP || shownIds.includes(overId)

   // a dated task dropped in Next Up takes that spot's day, the bare list means its last day
   const dropDateFor = (activeId, overId) => {
      const active = backlogTasks.find(t => t.id === activeId)
      if (!active?.backlog?.activationDate || !inNextUp(overId)) return null
      const over = backlogTasks.find(t => t.id === overId)
      const day = !over ? plan.lastDay
         : over.backlog?.activationDate ?? plan.dayOf.get(over.id) ?? tomorrow
      return day === active.backlog.activationDate ? null : day
   }

   const reorder = (activeId, overId) => {
      const active = backlogTasks.find(t => t.id === activeId)
      if (!active || !isNextUp(active) || !inNextUp(overId)) return taskActions.reorderTaskList(activeId, overId)
      if (active.backlog.activationDate) {
         const day = dropDateFor(activeId, overId)
         if (day) taskActions.setActivationDate(activeId, day)
         return
      }
      taskActions.reorderNextUpShown(shownIds, activeId, overId)
   }

   return { ...plan, mode, limit, setLimit, today, tomorrow, dropDateFor, reorder }
}
