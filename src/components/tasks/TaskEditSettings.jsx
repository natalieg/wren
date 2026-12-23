import useProjectsContext from '../../hooks/useProjectsContext'
import { isBlock } from '../../utils/blocks'
import { isRecurring, rhythmOf } from '../../utils/recurring'
import RhythmPicker from './RhythmPicker'
import TaskDateField from './TaskDateField'

const labelClass = 'w-16 text-xs text-text-secondary font-medium'

// where the task belongs, when it comes and, for habits, how often
export default function TaskEditSettings({ task, taskActions }) {
   const { projects } = useProjectsContext()
   const { handleFieldChange, changeHabitRhythm } = taskActions
   const selectId = `project_${task.id}`
   // a block's project decides which tasks it takes, so it stays what it was made for
   if (isBlock(task)) return null

   return (
      <div className='flex flex-col gap-2 pl-8'>
         <div className='flex items-center gap-2'>
            <label htmlFor={selectId} className={labelClass}>Project</label>
            <select id={selectId} className='input p-1 w-56' value={task.project ?? ''}
               onChange={(e) => handleFieldChange(task.id, 'project', e.target.value || undefined)}>
               <option value=''>no project</option>
               {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
         </div>
         <TaskDateField task={task} taskActions={taskActions} labelClass={labelClass} />
         {isRecurring(task) &&
            <div className='flex items-start gap-2'>
               <span className={`${labelClass} pt-3`}>Rhythm</span>
               <div className='-ml-4'>
                  <RhythmPicker rhythm={rhythmOf(task.recurring)}
                     onChange={(rhythm) => changeHabitRhythm(task.recurring.id, rhythm)} />
               </div>
            </div>}
      </div>
   )
}
