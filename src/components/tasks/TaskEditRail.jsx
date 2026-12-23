import { useState } from 'react'
import { isBlock } from '../../utils/blocks'
import { pinStartToday } from '../../utils/pins'
import { isRecurring, rhythmLabel, rhythmOf, startRecurring } from '../../utils/recurring'
import { formatClockTime, timeValueToToday } from '../../utils/formatTime'
import { logicalDayKey } from '../../utils/rollover'
import { loadSettings } from '../../utils/settings'
import { addedText } from '../../utils/taskAge'
import { canSpread } from '../../utils/dayPlan'
import Input from '../elements/Input'
import DayPlan from './DayPlan'
import ProjectBadge from './ProjectBadge'
import RailItem from './RailItem'
import RhythmPicker from './RhythmPicker'
import TaskEditActions from './TaskEditActions'
import TaskEditTimer from './TaskEditTimer'
import TaskEditWhen from './TaskEditWhen'

// right side of the edit modal: timer, settings as plain text, actions
export default function TaskEditRail({ task, taskActions, isRunning, trackedSeconds, closeModal, onKeyDown, focusMode }) {
   const [openItem, setOpenItem] = useState(null)
   const { handleFieldChange, changeHabitRhythm } = taskActions
   const toggle = (name) => ({ isOpen: openItem === name, onToggle: () => setOpenItem(openItem === name ? null : name) })

   // shows the pin only while it counts, same rule as the scheduler
   // eslint-disable-next-line react-hooks/purity -- display-only, never written to state
   const pinStart = pinStartToday(task, Date.now())
   const pinValue = pinStart !== null ? formatClockTime(pinStart) : ''
   const setPin = (value) => {
      handleFieldChange(task.id, 'fixedStart', value ? timeValueToToday(value) : undefined)
      if (isRecurring(task)) handleFieldChange(task.id, 'recurring', { ...task.recurring, fixedTime: value || undefined })
   }

   const rhythm = isRecurring(task) ? rhythmOf(task.recurring) : { type: 'once' }
   const changeRhythm = (next) => {
      if (next.type === 'once') return handleFieldChange(task.id, 'recurring', { ...task.recurring, active: false })
      if (isRecurring(task)) return changeHabitRhythm(task.recurring.id, next)
      const today = logicalDayKey(new Date(), loadSettings().rolloverHour)
      handleFieldChange(task.id, 'recurring', startRecurring(task, next, today))
   }

   return (
      <div className='flex flex-col bg-bg-base border-l border-border-soft px-4 pt-5 pb-3'>
         <TaskEditTimer task={task} taskActions={taskActions} isRunning={isRunning} trackedSeconds={trackedSeconds} onKeyDown={onKeyDown} showPlan={!focusMode} />
         <RailItem icon='clock' label='Starts at' value={pinValue ? `Starts at ${pinValue}` : 'No fixed start'} quiet={!pinValue} {...toggle('start')}>
            <div className='flex items-center gap-2'>
               <Input slim type='time' width='w-28' aria-label='Starts at' value={pinValue}
                  onChange={(e) => setPin(e.target.value)} onKeyDown={onKeyDown} />
               {pinValue &&
                  <button type='button' className='text-xs text-text-secondary underline cursor-pointer' onClick={() => setPin('')}>no fixed start</button>}
            </div>
         </RailItem>
         {/* a block lives on the day list and keeps the project it was made for */}
         {!isBlock(task) && <>
            <ProjectBadge projectId={task.project} onChange={(id) => handleFieldChange(task.id, 'project', id)} {...toggle('project')} />
            <TaskEditWhen task={task} taskActions={taskActions} {...toggle('when')} />
            <RailItem icon='repeat' label='Repeat' value={rhythm.type === 'once' ? 'once' : rhythmLabel(rhythm)} quiet={rhythm.type === 'once'} {...toggle('repeat')}>
               <RhythmPicker withOnce className='' rhythm={rhythm} onChange={changeRhythm} />
            </RailItem>
         </>}
         {focusMode && canSpread(task) &&
            <DayPlan task={task} taskActions={taskActions} isRunning={isRunning} trackedSeconds={trackedSeconds} />}
         <TaskEditActions task={task} taskActions={taskActions} closeModal={closeModal} />
         <p className='mt-auto pt-3 text-[11px] text-text-muted'>{addedText(task)}</p>
      </div>
   )
}
