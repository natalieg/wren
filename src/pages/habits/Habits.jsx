import { useContext } from 'react'
import DocWrapper from '../../components/DocWrapper'
import TasksContext from '../../context/TasksContext'
import { groupHabits } from '../../utils/recurring'
import HabitRow from './HabitRow'
import { Divider } from '../../components/elements/Divider'
import { BACKLOG } from '../../utils/constants'
import useHistoryContext from '../../hooks/useHistoryContext'
import { doneDaysByHabit } from '../../utils/habitDays'
import { logicalDayKey } from '../../utils/rollover'
import { loadSettings } from '../../utils/settings'

const NO_DAYS = new Set()

// baseline: every recurring task as one habit, UI/UX grows from here
export default function Habits() {
   const { taskList, taskActions } = useContext(TasksContext)
   const { history } = useHistoryContext()
   const { rolloverHour } = loadSettings()
   const today = logicalDayKey(new Date(), rolloverHour)
   const doneByHabit = doneDaysByHabit(history, rolloverHour)

   const habits = groupHabits(taskList)
   const plannedHabits = habits.filter(habit => habit.task.list !== BACKLOG)
   const unplannedHabits = habits.filter(habit => habit.task.list === BACKLOG)

   const renderRow = habit => (
      <HabitRow key={habit.id} habit={habit} today={today}
         doneDays={doneByHabit.get(habit.id) ?? NO_DAYS}
         onEdit={() => taskActions.setEditingTaskId(habit.task.id)}
         toggleDone={taskActions.toggleDone}
         toggleHabitDay={taskActions.toggleHabitDay}
         changeHabitRhythm={taskActions.changeHabitRhythm} />
   )

   return (
      <DocWrapper header='Habits' className='w-full lg:w-1/2 xl:w-[40%] min-w-150 mx-auto'>
         {habits.length === 0
            ? <p className='text-sm text-text-muted'>No habits yet. Mark a task as recurring (↻) in its edit view.</p>
            : <div className='flex flex-col gap-2 w-full'>
               {plannedHabits.map(renderRow)}
               {unplannedHabits.length > 0 && <Divider label='Paused' />}
               {unplannedHabits.map(renderRow)}
            </div>}
      </DocWrapper>
   )
}
