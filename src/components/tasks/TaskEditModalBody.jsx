import Textarea from '../elements/Textarea'
import Checkbox from '../elements/Checkbox'
import { isBlock } from '../../utils/blocks'
import { DONE } from '../../utils/constants'
import SubtaskList from './SubtaskList'
import TaskEditNotes from './TaskEditNotes'
import TaskEditRail from './TaskEditRail'

// left: the work itself (subtasks, notes), right: everything about it
export default function TaskEditModalBody({ task, closeModal, isRunning, trackedSeconds, taskActions, className = '', focusMode, hasCopies, notesOutOfSync }) {
   const { id, label } = task
   const { handleFieldChange, toggleDone } = taskActions

   // Enter only leaves the field, Escape closes the modal
   const handleKeyDown = (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
         e.preventDefault()  //prevents \n in label
         e.currentTarget.blur()
      }
   }

   return (
      // -m-2 lets the rail reach the window edge
      <div id={`taskEditModalBody_${id}`} className={`-m-2 grid overflow-y-auto scrollbar-thin scrollbar-thumb-purple-400/60
         ${focusMode ? 'h-[75vh] grid-cols-[minmax(0,1fr)_25rem]' : 'max-h-[80vh] grid-cols-[minmax(0,1fr)_14.5rem]'} ${className}`}>
         <div className={`flex flex-col gap-4 ${focusMode ? 'px-8 py-6' : 'px-6 py-5'}`}>
            <div className='flex gap-3 items-start'>
               <div className='pt-2'>
                  <Checkbox id={id} aria-label='Mark as done' onToggle={() => toggleDone(id)} checked={task.list === DONE} />
               </div>
               <Textarea placeholder='Task description' value={label} rows={1} className='task-title'
                  onChange={(e) => handleFieldChange(id, 'label', e.target.value)}
                  onKeyDown={handleKeyDown} />
            </div>
            {!isBlock(task) && <SubtaskList task={task} taskActions={taskActions} isRunning={isRunning} trackedSeconds={trackedSeconds} />}
            <TaskEditNotes task={task} taskActions={taskActions} hasCopies={hasCopies} notesOutOfSync={notesOutOfSync} />
         </div>
         <TaskEditRail task={task} taskActions={taskActions} isRunning={isRunning} trackedSeconds={trackedSeconds}
            closeModal={closeModal} onKeyDown={handleKeyDown} focusMode={focusMode} />
      </div>
   )
}
