import { useState } from 'react'
import Checkbox from '../../components/elements/Checkbox'
import { BACKLOG, DONE } from '../../utils/constants'
import { rhythmOf, rhythmLabel, WEEKDAYS } from '../../utils/recurring'
import { weekdayOf } from '../../utils/rollover'
import RhythmPicker from './RhythmPicker'

export default function HabitRow({ habit, onEdit, toggleDone, changeHabitRhythm }) {
   const { id, task, count } = habit
   const [pickerOpen, setPickerOpen] = useState(false)
   const rhythm = rhythmOf(task.recurring)
   // a copy waiting in the backlog shows the day it comes back
   const waitingDay = task.list === BACKLOG ? task.backlog?.activationDate : null
   const waitingName = waitingDay && WEEKDAYS.find(w => w.day === weekdayOf(waitingDay)).name

   return (
      <div className='w-full rounded-md border border-border-soft hover:border-accent-muted transition-colors'>
         <div onClick={onEdit} title='Edit habit' className='flex items-center gap-3 px-4 py-2 cursor-pointer'>
            <Checkbox id={task.id} onToggle={toggleDone} checked={task.list === DONE} />
            <span className='flex-1 font-medium'>{task.label}</span>
            {waitingName && <span className='text-xs text-text-muted' title={waitingDay}>next: {waitingName}</span>}
            <button type='button' title='Change rhythm'
               onClick={e => { e.stopPropagation(); setPickerOpen(open => !open) }}
               className='text-xs text-text-muted px-2 py-0.5 rounded-md border border-dashed border-border-soft hover:border-accent-muted'>
               ↻ {rhythmLabel(rhythm)}
            </button>
            {task.recurring.fixedTime && <span className='text-xs text-text-muted'>📌 {task.recurring.fixedTime}</span>}
            <span className='text-xs text-text-muted w-12 text-right'>{task.time} min</span>
            <span className='text-xs text-text-muted w-10 text-right' title='Completions'>✓ {count}</span>
         </div>
         {pickerOpen && <RhythmPicker rhythm={rhythm} onChange={r => changeHabitRhythm(id, r)} />}
      </div>
   )
}
