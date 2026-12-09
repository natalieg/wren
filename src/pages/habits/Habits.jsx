import { useContext } from 'react'
import DocWrapper from '../../components/DocWrapper'
import TasksContext from '../../context/TasksContext'
import { groupHabits } from '../../utils/recurring'
import HabitRow from './HabitRow'

// baseline: every recurring task as one habit, UI/UX grows from here
export default function Habits() {
   const { taskList, taskActions } = useContext(TasksContext)
   const habits = groupHabits(taskList)

   return (
      <DocWrapper header='Habits' className='w-full lg:w-1/2 xl:w-[40%] min-w-150 mx-auto'>
         {habits.length === 0
            ? <p className='text-sm text-text-muted'>No habits yet. Mark a task as recurring (↻) in its edit view.</p>
            : <div className='flex flex-col gap-2 w-full'>
               {habits.map(habit => (
                  <HabitRow key={habit.id} habit={habit}
                     onEdit={() => taskActions.setEditingTaskId(habit.task.id)}
                     toggleDone={taskActions.toggleDone}
                     changeHabitRhythm={taskActions.changeHabitRhythm} />
               ))}
            </div>}
      </DocWrapper>
   )
}
