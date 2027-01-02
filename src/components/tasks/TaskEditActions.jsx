import { useState } from 'react'
import { DONE, RETIRED } from '../../utils/constants'
import { isRecurring, isResting } from '../../utils/recurring'
import DeleteHabitModal from './DeleteHabitModal'

// same actions as the right click menu, at the bottom of the edit modal
export default function TaskEditActions({ task, taskActions, closeModal }) {
   const { pauseHabit, retireHabit, resumeHabit, handleCopyTask, onDelete, deleteHabit, moveTaskToList } = taskActions
   const [confirming, setConfirming] = useState(false)
   const isHabit = isRecurring(task)
   const isRetired = task.list === RETIRED
   const habitId = task.recurring?.id

   const button = (label, action, className = '') => (
      <button type='button' className={`min-h-8 text-sm font-medium cursor-pointer hover:underline ${className}`} onClick={action}>{label}</button>
   )
   const andClose = (action) => () => { action(); closeModal() }

   return (
      <div className='flex flex-wrap gap-x-4 mt-auto pt-1 border-t border-border-soft text-text-secondary'>
         {isHabit && (isResting(task)
            ? button(isRetired ? 'Bring back' : 'Resume habit', andClose(() => resumeHabit(habitId)))
            // stays open for the "back on" date; a finished task isn't the paused one, so that closes
            : button('Pause habit', task.list === DONE ? andClose(() => pauseHabit(habitId)) : () => pauseHabit(habitId)))}
         {isHabit && !isRetired && button('Retire habit', andClose(() => retireHabit(habitId)))}
         {!isHabit && button('Duplicate', andClose(() => handleCopyTask(task.id)))}
         {isHabit
            ? button('Delete habit', () => setConfirming(true), 'ml-auto text-failure')
            : button('Delete', andClose(() => onDelete(task.id)), 'ml-auto text-failure')}
         {confirming &&
            <DeleteHabitModal task={task} moveTaskToList={moveTaskToList}
               deleteHabit={(id) => { deleteHabit(id); closeModal() }}
               retireHabit={(id) => { retireHabit(id); closeModal() }}
               onClose={() => setConfirming(false)} />}
      </div>
   )
}
