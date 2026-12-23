import useProjectsContext from '../../hooks/useProjectsContext'
import { isBlock } from '../../utils/blocks'
import { isRecurring, rhythmOf } from '../../utils/recurring'
import RhythmPicker from './RhythmPicker'

// where the task belongs and, for habits, how often it comes back
export default function TaskEditSettings({ task, taskActions }) {
   const { projects } = useProjectsContext()
   const { handleFieldChange, changeHabitRhythm } = taskActions
   const selectId = `project_${task.id}`
   // a block's project decides which tasks it takes, so it stays what it was made for
   if (isBlock(task)) return null

   return (
      <div className='flex flex-col gap-2 pl-8'>
         <div className='flex items-center gap-2'>
            <label htmlFor={selectId} className='w-16 text-xs text-text-secondary font-medium'>Project</label>
            <select id={selectId} className='input p-1 w-56' value={task.project ?? ''}
               onChange={(e) => handleFieldChange(task.id, 'project', e.target.value || undefined)}>
               <option value=''>no project</option>
               {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
         </div>
         {isRecurring(task) &&
            <div className='flex items-start gap-2'>
               <span className='w-16 pt-3 text-xs text-text-secondary font-medium'>Rhythm</span>
               <div className='-ml-4'>
                  <RhythmPicker rhythm={rhythmOf(task.recurring)}
                     onChange={(rhythm) => changeHabitRhythm(task.recurring.id, rhythm)} />
               </div>
            </div>}
      </div>
   )
}
