import { rhythmOf, rhythmLabel, openPause } from '../../utils/recurring'
import { dayTitle } from '../../utils/habitDays'
import { RETIRED } from '../../utils/constants'

// a paused or retired habit: nothing to tick, only the way back
export default function RestingHabitRow({ habit, onEdit, resumeHabit }) {
   const { id, task, count } = habit
   const { from: since, until } = openPause(task) ?? {}
   const isRetired = task.list === RETIRED

   return (
      <div onClick={onEdit} title='Edit habit' data-task-id={task.id} data-task-context='tasks'
         className='w-full flex items-center justify-between gap-2 px-3 py-2 cursor-pointer rounded-md border border-dashed border-border-soft hover:border-accent-muted transition-colors'>
         <div className='flex flex-col'>
            <span className='font-medium text-text-muted'>{task.label}</span>
            <span className='text-xs text-text-muted'>
               ↻ {rhythmLabel(rhythmOf(task.recurring))}{since && ` · ${task.list} since ${dayTitle(since)}`}{until && ` · back on ${dayTitle(until)}`}
            </span>
         </div>
         <div className='flex items-center gap-2'>
            <button type='button' className='softButton text-xs'
               onClick={e => { e.stopPropagation(); resumeHabit(id) }}>
               {isRetired ? 'Bring back' : 'Resume'}
            </button>
            <span className='text-xs text-text-muted w-6 text-right' title='Completions'>✓ {count}</span>
         </div>
      </div>
   )
}
