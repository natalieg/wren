import { formatTime } from '../../utils/formatTime'
import { loadSettings } from '../../utils/settings'
import { isTimeSynced, subtaskMinutes, withEmptyBox } from '../../utils/subtasks'
import Checkbox from '../elements/Checkbox'

const plainInput = 'min-w-0 bg-transparent outline-none rounded-sm px-1 focus:bg-bg-base'

export default function SubtaskList({ task, taskActions }) {
   const { subtasks = [] } = task
   const save = (next) => taskActions.setSubtasks(task.id, { subtasks: next })
   const patch = (id, changes) => save(subtasks.map(s => s.id === id ? { ...s, ...changes } : s))

   // subtasks are typed in the notes: puts an empty box there with the cursor behind it
   const startTyping = () => {
      const notes = withEmptyBox(task.notes)
      taskActions.handleFieldChange(task.id, 'notes', notes)
      requestAnimationFrame(() => {
         const field = document.getElementById(`notes_${task.id}`)
         field?.focus()
         field?.setSelectionRange(notes.length, notes.length)
      })
   }

   const sum = subtaskMinutes(task)
   const synced = isTimeSynced(task, loadSettings().syncSubtaskTime)

   return (
      <div className='flex flex-col'>
         {subtasks.map(s => (
            <div key={s.id} className='group flex items-center gap-2 min-h-10 border-b border-border-soft'>
               <Checkbox id={s.id} checked={s.done} aria-label={s.label} onToggle={() => patch(s.id, { done: !s.done })} />
               <input aria-label='Subtask' value={s.label}
                  className={`${plainInput} grow ${s.done ? 'line-through text-text-muted' : ''}`}
                  onChange={(e) => patch(s.id, { label: e.target.value })} />
               <input aria-label={`Minutes for ${s.label}`} inputMode='numeric' placeholder='–' value={s.time ?? ''}
                  className={`${plainInput} w-10 text-right text-sm`}
                  onChange={(e) => patch(s.id, { time: parseInt(e.target.value) || null })} />
               <span className='text-xs text-text-secondary'>min</span>
               <button type='button' aria-label={`Remove ${s.label}`} onClick={() => save(subtasks.filter(x => x.id !== s.id))}
                  className='px-1 text-text-muted hover:text-text-primary cursor-pointer opacity-0 group-hover:opacity-100 focus-visible:opacity-100'>✕</button>
            </div>
         ))}
         <button type='button' onClick={startTyping}
            className='self-start min-h-10 px-1 font-medium text-text-secondary cursor-pointer hover:text-accent-primary'>
            + add a subtask
         </button>
         {sum > 0 &&
            <label className='flex items-center gap-2 px-1 py-1 text-sm cursor-pointer'>
               <input type='checkbox' className='accent-accent-primary' checked={synced}
                  onChange={() => taskActions.setSubtaskTimeSync(task.id, !synced)} />
               Sync time with subtasks
               <span className='text-text-secondary'>
                  {synced ? `= ${formatTime(sum)}` : `${formatTime(sum)} in subtasks, ${formatTime(task.time || 0)} planned`}
               </span>
            </label>}
      </div>
   )
}
