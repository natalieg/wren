import { DONE } from '../../utils/constants'
import { isRecurring } from '../../utils/recurring'
import { openSubtasks } from '../../utils/subtasks'
import ConfirmModal from '../elements/ConfirmModal'

// the question or hint for a task ticked with open subtasks, see useOpenSubtaskCheck
export default function OpenSubtaskCheck({ task, asking, taskActions, onClose }) {
   const count = openSubtasks(task).length
   if (!task || count === 0) return null
   const open = `${count} ${count === 1 ? 'subtask' : 'subtasks'}`
   const andClose = (action) => () => { action(task.id); onClose() }

   if (asking) return (
      <ConfirmModal title='open subtasks' danger={false}
         message={`${open} of "${task.label}" ${count === 1 ? 'is' : 'are'} still open.`}
         cancelLabel='Cancel'
         alternatives={isRecurring(task) ? [] : [{ label: 'Done for today', onClick: andClose(taskActions.doneForToday) }]}
         confirmLabel='Finish all' onConfirm={andClose(taskActions.finishWithSubtasks)}
         onCancel={onClose} />
   )
   // undone or finished otherwise in the meantime
   if (task.list !== DONE) return null
   return (
      <div role='status' className='fixed bottom-6 left-1/2 z-60 -translate-x-1/2 flex items-center gap-3 rounded-pill border border-accent-muted bg-surface px-4 py-2 text-sm shadow-lg'>
         Finished with {open} open
         <button type='button' className='font-bold text-accent-primary cursor-pointer hover:underline'
            data-tip='Not finished, it comes back' onClick={andClose(taskActions.doneForToday)}>Done for today</button>
         <button type='button' aria-label='Close' className='text-text-muted cursor-pointer hover:text-text-primary' onClick={onClose}>✕</button>
      </div>
   )
}
