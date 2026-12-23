import { useState } from 'react'
import { ACTIVE, BACKLOG, NEXTUP, PAUSED } from '../../utils/constants'
import { openPause } from '../../utils/recurring'
import { addDays } from '../../utils/rollover'

// the day a task comes (back) into the day list: planned for the backlog, end of the pause for a habit
export default function TaskDateField({ task, taskActions, today, estimate }) {
   // half-typed dates stay here, a year typed as 0002 must not count as overdue
   const [draft, setDraft] = useState(null)
   const isPaused = task.list === PAUSED

   const id = `comesOn_${task.id}`
   const tomorrow = addDays(today, 1)
   const saved = (isPaused ? openPause(task)?.until : task.backlog?.activationDate) ?? ''
   const showsEstimate = !saved && !!estimate && draft === null

   const save = (date) => {
      if (isPaused) return taskActions.setPauseUntil(task.recurring.id, date)
      // a later day takes it off today's list
      if (task.list === ACTIVE) taskActions.moveTaskToList(task.id, BACKLOG, { bucket: NEXTUP })
      taskActions.setActivationDate(task.id, date)
   }
   const handleChange = (e) => {
      setDraft(e.target.value)
      if (e.target.value >= tomorrow) save(e.target.value)
   }
   const handleBlur = () => {
      if (draft === '' && saved) save(null)
      setDraft(null)
   }

   return (
      <div>
         <label htmlFor={id} className='block text-xs text-text-secondary font-medium'>{isPaused ? 'Back on' : 'Date'}</label>
         <div className='flex items-center gap-2'>
            <input id={id} type='date' className={`input input-slim px-2 py-1 w-full bg-surface ${showsEstimate ? 'input-estimate' : ''}`} min={tomorrow}
               value={draft ?? (saved || estimate || '')} onChange={handleChange} onBlur={handleBlur} />
            {saved &&
               <button type='button' aria-label='Remove date' className='text-xs text-text-muted hover:text-text-primary cursor-pointer'
                  onClick={() => { setDraft(null); save(null) }}>✕</button>}
         </div>
         {showsEstimate &&
            <span className='text-xs text-text-secondary'>
               estimated ·{' '}
               <button type='button' className='underline cursor-pointer hover:text-text-primary' onClick={() => save(estimate)}>
                  make it fixed
               </button>
            </span>}
         {isPaused && !saved && <span className='text-xs text-text-secondary'>until you resume it</span>}
      </div>
   )
}
