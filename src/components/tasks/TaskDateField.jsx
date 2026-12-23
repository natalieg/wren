import { useContext, useState } from 'react'
import TasksContext from '../../context/TasksContext'
import { estimatedDay } from '../../utils/nextUpLimit'
import { BACKLOG, PAUSED } from '../../utils/constants'
import { openPause } from '../../utils/recurring'
import { addDays, logicalDayKey } from '../../utils/rollover'
import { loadSettings } from '../../utils/settings'

// the day a task comes (back) into the day list: planned for the backlog, end of the pause for a habit
export default function TaskDateField({ task, taskActions, labelClass }) {
   // half-typed dates stay here, a year typed as 0002 must not count as overdue
   const [draft, setDraft] = useState(null)
   const { taskList = [] } = useContext(TasksContext)
   const isPaused = task.list === PAUSED
   if (!isPaused && task.list !== BACKLOG) return null

   const id = `comesOn_${task.id}`
   const { rolloverHour, nextUpLimitMode, nextUpLimit } = loadSettings()
   const tomorrow = addDays(logicalDayKey(new Date(), rolloverHour), 1)
   const saved = (isPaused ? openPause(task)?.until : task.backlog?.activationDate) ?? ''
   // only shown, never saved until it's picked
   const estimate = saved ? null : estimatedDay(task, taskList, { mode: nextUpLimitMode, limit: nextUpLimit }, tomorrow)
   const showsEstimate = !!estimate && draft === null
   const save = (date) => isPaused
      ? taskActions.setPauseUntil(task.recurring.id, date)
      : taskActions.setActivationDate(task.id, date)

   const handleChange = (e) => {
      setDraft(e.target.value)
      if (e.target.value >= tomorrow) save(e.target.value)
   }
   const handleBlur = () => {
      if (draft === '' && saved) save(null)
      setDraft(null)
   }

   return (
      <div className='flex items-center gap-2'>
         <label htmlFor={id} className={labelClass}>{isPaused ? 'Back on' : 'Date'}</label>
         <input id={id} type='date' className={`input p-1 w-40 ${showsEstimate ? 'input-estimate' : ''}`} min={tomorrow}
            value={draft ?? (saved || estimate || '')} onChange={handleChange} onBlur={handleBlur} />
         {showsEstimate &&
            <span className='text-xs text-text-muted'>
               estimated ·{' '}
               <button type='button' className='underline cursor-pointer hover:text-text-primary' onClick={() => save(estimate)}>
                  make it fixed
               </button>
            </span>}
         {saved
            ? <button type='button' aria-label='Remove date' className='text-xs text-text-muted hover:text-text-primary cursor-pointer'
               onClick={() => { setDraft(null); save(null) }}>✕</button>
            : isPaused && <span className='text-xs text-text-muted'>until you resume it</span>}
      </div>
   )
}
