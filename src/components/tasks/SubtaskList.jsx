import { DONE } from '../../utils/constants'
import { formatTime, formatTimeWithSeconds } from '../../utils/formatTime'
import { isResting } from '../../utils/recurring'
import { loadSettings } from '../../utils/settings'
import { GENERAL, isTimeSynced, subtaskAfter, subtaskMinutes, timeSections, withEmptyBox } from '../../utils/subtasks'
import Checkbox from '../elements/Checkbox'
import StepInput from '../elements/StepInput'
import SubtaskTracked from './SubtaskTracked'

const plainInput = 'min-w-0 bg-transparent outline-none rounded-sm px-1 focus:bg-bg-base'

// hidden keeps its space, so the minutes stay in one column
function SubtaskPlay({ label, active, hidden, onClick }) {
   return (
      <button type='button' aria-label={`${active ? 'Pause' : 'Start'} ${label}`} onClick={onClick}
         className={`grid size-7 shrink-0 place-items-center rounded-full border cursor-pointer ${hidden ? 'invisible' : ''}
            ${active ? 'border-accent-primary bg-accent-primary text-white' : 'border-accent-muted text-accent-primary hover:border-accent-primary'}`}>
         <svg width='12' height='12' viewBox='0 0 12 12' fill='currentColor' aria-hidden='true'>
            <path d={active ? 'M2.5 1.5H5v9H2.5zM7 1.5h2.5v9H7z' : 'M3 1.5v9L10.5 6z'} />
         </svg>
      </button>
   )
}

export default function SubtaskList({ task, taskActions, isRunning, trackedSeconds }) {
   const { subtasks = [] } = task
   const patch = (id, changes) => taskActions.changeSubtasks(task.id, { update: list => list.map(s => s.id === id ? { ...s, ...changes } : s) })
   const remove = (id) => taskActions.changeSubtasks(task.id, { update: list => list.filter(s => s.id !== id) })

   const canTrack = task.list !== DONE && !isResting(task)
   const runs = (s) => isRunning && task.runningSubtaskId === s.id
   const secondsOf = (s) => (s.trackedTime || 0) + (runs(s) ? trackedSeconds : 0)
   const { syncSubtaskTime, playStartsSubtask } = loadSettings()
   // a ticked subtask is done, the timer goes on with the next one
   const toggle = (s) => {
      if (runs(s) && !s.done) taskActions.startTracking(task.id, playStartsSubtask ? subtaskAfter(subtasks, s.id) : null)
      patch(s.id, { done: !s.done })
   }
   const general = subtasks.length > 0 && timeSections(task, isRunning ? trackedSeconds : 0).find(s => s.id === GENERAL)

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
   const synced = isTimeSynced(task, syncSubtaskTime)

   return (
      <div className='flex flex-col'>
         {subtasks.map(s => (
            <div key={s.id} className={`group flex items-center gap-2 min-h-10 border-b border-border-soft ${runs(s) ? 'bg-accent-soft/20' : ''}`}>
               <Checkbox id={s.id} checked={s.done} aria-label={s.label} onToggle={() => toggle(s)} />
               <input aria-label='Subtask' value={s.label}
                  className={`${plainInput} grow ${s.done ? 'line-through text-text-muted' : ''}`}
                  onChange={(e) => patch(s.id, { label: e.target.value })} />
               <SubtaskTracked label={s.label} seconds={secondsOf(s)} isRunning={runs(s)}
                  onChange={(seconds) => taskActions.setSubtaskTime(task.id, s.id, seconds)} />
               <StepInput aria-label={`Minutes for ${s.label}`} inputMode='numeric' placeholder='–' value={s.time ?? ''}
                  onStep={(direction) => patch(s.id, { time: Math.max((s.time || 0) + direction, 0) || null })}
                  className={`${plainInput} w-10 text-right text-sm`}
                  onChange={(e) => patch(s.id, { time: parseInt(e.target.value) || null })} />
               <span className='text-xs text-text-secondary'>min</span>
               <button type='button' aria-label={`Remove ${s.label}`} onClick={() => remove(s.id)}
                  className='px-1 text-text-muted hover:text-text-primary cursor-pointer opacity-0 group-hover:opacity-100 focus-visible:opacity-100'>✕</button>
               {canTrack && <SubtaskPlay label={s.label} active={runs(s)} hidden={s.done}
                  onClick={() => runs(s) ? taskActions.stopTracking() : taskActions.startTracking(task.id, s.id)} />}
            </div>
         ))}
         {/* time that belongs to no subtask */}
         {general &&
            <div className='flex justify-between px-1 py-1.5 text-xs text-text-muted' title='Time without a subtask'>
               general <span className='tnum'>{formatTimeWithSeconds(Math.floor(general.seconds))}</span>
            </div>}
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
