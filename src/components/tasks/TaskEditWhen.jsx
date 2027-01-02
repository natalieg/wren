import { useContext } from 'react'
import TasksContext from '../../context/TasksContext'
import { withoutBlocksOnly } from '../../utils/blocks'
import { bucketOptions } from '../../utils/buckets'
import { ACTIVE, BACKLOG, DONE, NEXTUP, PAUSED, RETIRED } from '../../utils/constants'
import { dayName, estimatedDay } from '../../utils/nextUpLimit'
import { openPause } from '../../utils/recurring'
import { addDays, logicalDayKey } from '../../utils/rollover'
import { loadSettings } from '../../utils/settings'
import ChipGroup from '../elements/ChipGroup'
import RailItem from './RailItem'
import TaskDateField from './TaskDateField'

const PLACES = [{ value: ACTIVE, label: 'Today' }, ...bucketOptions.map(({ value, label }) => ({ value, label }))]
const RESTING = { [DONE]: 'Done', [PAUSED]: 'Paused', [RETIRED]: 'Retired' }

// where the task is and which day it comes, a click changes both
export default function TaskEditWhen({ task, taskActions, isOpen, onToggle }) {
   const { taskList = [], blocksOnlyProjects = new Set() } = useContext(TasksContext)
   const { handleFieldChange, moveTaskToList } = taskActions
   const { rolloverHour, nextUpLimitMode, nextUpLimit } = loadSettings()
   const today = logicalDayKey(new Date(), rolloverHour)
   const place = task.list === BACKLOG ? task.backlog?.bucket ?? NEXTUP : task.list

   const moveTo = (target) => {
      if (target === ACTIVE) moveTaskToList(task.id, ACTIVE)
      else if (task.list === BACKLOG) handleFieldChange(task.id, BACKLOG, { ...task.backlog, bucket: target })
      else moveTaskToList(task.id, BACKLOG, { bucket: target })
   }

   // only shown, never saved until it's picked
   const fixed = task.list === PAUSED ? openPause(task)?.until : task.backlog?.activationDate
   const estimate = fixed ? null : estimatedDay(task, withoutBlocksOnly(taskList, blocksOnlyProjects), { mode: nextUpLimitMode, limit: nextUpLimit }, addDays(today, 1))
   const fullDay = (day) => dayName(day, today, undefined, { full: true })
   const hint = task.list === ACTIVE ? fullDay(today)
      : fixed ? `${task.list === PAUSED ? 'back ' : ''}${fullDay(fixed)}`
         : estimate ? `~${fullDay(estimate)}` : null

   const item = { icon: 'calendar', label: 'When', hint, value: RESTING[task.list] ?? PLACES.find(p => p.value === place)?.label }
   // done and retired tasks come back through the checkbox or the buttons below
   if (task.list === DONE || task.list === RETIRED) return <RailItem {...item} quiet />
   return (
      <RailItem {...item} isOpen={isOpen} onToggle={onToggle}>
         {task.list !== PAUSED && <ChipGroup label='When' options={PLACES} value={place} onChange={moveTo} />}
         <TaskDateField task={task} taskActions={taskActions} today={today} estimate={estimate} />
      </RailItem>
   )
}
