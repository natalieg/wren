import { useState } from 'react'
import Checkbox from '../../components/elements/Checkbox'
import { BACKLOG, DONE } from '../../utils/constants'
import { rhythmOf, rhythmLabel, WEEKDAYS } from '../../utils/recurring'
import { weekdayOf } from '../../utils/rollover'
import PostponedBadge from '../../components/tasks/PostponedBadge'
import RhythmPicker from '../../components/tasks/RhythmPicker'
import HabitStrip from './HabitStrip'

export default function HabitRow({ habit, doneDays, today, onEdit, toggleDone, toggleHabitDay, changeHabitRhythm }) {
   const { id, task, count } = habit
   const [pickerOpen, setPickerOpen] = useState(false)
   const rhythm = rhythmOf(task.recurring)
   // a copy waiting in the backlog shows the day it comes back
   // put off today is greyed out, simply not due today only a bit paler
   const isWaiting = task.list === BACKLOG
   const isPutOff = isWaiting && task.postponedOn === today
   const waitingDay = task.list === BACKLOG ? task.backlog?.activationDate : null
   const waitingName = waitingDay && WEEKDAYS.find(w => w.day === weekdayOf(waitingDay)).name

   return (
      // the data attributes bring the right click menu and the task shortcuts
      <div data-task-id={task.id} data-task-context='tasks'
         className='w-full rounded-md border border-border-soft hover:border-accent-muted transition-colors'>
         <div onClick={onEdit} title='Edit habit'
            className={`flex items-center justify-between gap-2 px-2 py-2 cursor-pointer ${isPutOff ? 'rounded-md bg-text-muted/10' : ''}`}>
            <div className={`flex items-center ${isPutOff ? 'opacity-50' : isWaiting ? 'opacity-70' : ''}`}>
               <Checkbox id={task.id} onToggle={toggleDone} checked={task.list === DONE} />
               <div className='flex flex-col pl-2'>
                  <span className='flex-1 pl-1 font-medium'>{task.label}<PostponedBadge task={task} /></span>
                  <div>
                     <button type='button' title='Change rhythm'
                        onClick={e => { e.stopPropagation(); setPickerOpen(open => !open) }}
                        className='text-xs text-text-muted px-2 py-0.5 rounded-md border border-dashed border-border-soft hover:border-accent-muted'>
                        ↻ {rhythmLabel(rhythm)}
                     </button>
                     {task.recurring.fixedTime && <span className='text-xs text-text-muted'>📌 {task.recurring.fixedTime}</span>}
                     <span className='text-xs text-text-muted w-12 text-right'>{task.time} min</span>
                  </div>
               </div>
            </div>
            {/* code below > check for implementation state */}
            {/* {waitingName && <span className='text-xs text-text-muted' title={waitingDay}>next: {waitingName}</span>} */}
            <div className='flex items-center gap-2'>
               <HabitStrip doneDays={doneDays} rhythm={rhythm} today={today} startDate={task.recurring.startDate}
                  pauses={task.recurring.pauses} postponedDays={[...(task.recurring.postponedDays ?? []), task.postponedOn]}
                  onToggleToday={() => toggleDone(task.id)} onToggleDay={day => toggleHabitDay(id, day)} />
               <span className='text-xs text-text-muted w-6 text-right' title='Completions'>✓ {count}</span>
            </div>
         </div>
         {pickerOpen && <RhythmPicker rhythm={rhythm} onChange={r => changeHabitRhythm(id, r)} />}
      </div>
   )
}
