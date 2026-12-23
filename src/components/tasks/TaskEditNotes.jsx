import { isBlock } from '../../utils/blocks'
import { isRecurring, carriesNotes } from '../../utils/recurring'
import { countCheckboxes, extractCheckboxes, takeCheckboxLine, withoutEmptyBoxes } from '../../utils/subtasks'
import CheckboxWithLabel from '../elements/CheckboxWithLabel'
import Textarea from '../elements/Textarea'

export default function TaskEditNotes({ task, taskActions, hasCopies, notesOutOfSync, onKeyDown }) {
   const { id, notes = '', noteSynch, subtasks = [] } = task
   const { handleFieldChange, setSubtasks, toggleNoteSynch, toggleHabitNotes } = taskActions
   // a block has tasks, not subtasks
   const canConvert = !isBlock(task)
   const boxes = canConvert ? countCheckboxes(notes) : 0

   // Enter on a "[] sketch 30m" line turns it into a subtask
   const takeLine = (text, cursor) => {
      const taken = takeCheckboxLine(text, cursor)
      if (taken) setSubtasks(id, { subtasks: [...subtasks, taken.subtask], notes: taken.notes })
      return taken
   }
   const dropEmptyBoxes = () => {
      const cleaned = withoutEmptyBoxes(notes)
      if (canConvert && cleaned !== notes) handleFieldChange(id, 'notes', cleaned)
   }
   const convertAll = () => {
      const found = extractCheckboxes(notes)
      setSubtasks(id, { subtasks: [...subtasks, ...found.subtasks], notes: found.notes })
   }

   return (
      <div className='flex flex-col gap-1.5'>
         <div className='flex items-center gap-2'>
            <span className='text-xs text-text-secondary font-medium'>Notes</span>
            <div className='ml-auto flex items-center gap-2'>
               {notesOutOfSync &&
                  <span className='text-[12px] text-gold' title="Other copies of this task are still synching notes — this one isn't">
                     ⚠ out of sync
                  </span>}
               {/* habits: carries notes and subtasks into the next day, a habit-wide switch */}
               {isRecurring(task)
                  ? <CheckboxWithLabel onChange={() => toggleHabitNotes(task.recurring.id)} checked={carriesNotes(task.recurring)} label='Sync Notes' />
                  : (hasCopies || noteSynch) &&
                  <CheckboxWithLabel onChange={() => toggleNoteSynch(id)} checked={!!noteSynch} label='Sync with copies' />}
            </div>
         </div>
         <Textarea id={`notes_${id}`} placeholder='Notes' value={notes} className='min-h-32'
            onChange={(e) => handleFieldChange(id, 'notes', e.target.value)} onBlur={dropEmptyBoxes}
            onTakeLine={canConvert ? takeLine : undefined} onKeyDown={onKeyDown} />
         {canConvert &&
            <div className='flex flex-wrap items-center justify-between gap-2 min-h-7'>
               <span className='text-xs text-text-secondary'>[] sketch 30m + Enter makes a subtask</span>
               {boxes > 0 &&
                  // keeps the focus in the notes, their blur could move the button away under the click
                  <button type='button' onMouseDown={(e) => e.preventDefault()} onClick={convertAll}
                     className='rounded-pill border border-dashed border-accent-primary px-3 py-0.5 text-sm font-medium cursor-pointer hover:bg-accent-soft/40'>
                     Turn {boxes} {boxes === 1 ? 'checkbox into a subtask' : 'checkboxes into subtasks'}
                  </button>}
            </div>}
      </div>
   )
}
