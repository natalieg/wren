import { useContext, useState } from 'react'
import DocWrapper from '../../components/DocWrapper'
import TasksContext from '../../context/TasksContext'
import { groupHabits, sortHabits } from '../../utils/recurring'
import SettingsGear from '../../components/elements/SettingsGear'
import HabitRow from './HabitRow'
import HabitsSettings from './HabitsSettings'
import NewHabit from './NewHabit'
import RestingHabitRow from './RestingHabitRow'
import CollapsableDiv from '../../components/CollapsableDiv'
import { ACTIVE, PAUSED, RETIRED } from '../../utils/constants'
import useHistoryContext from '../../hooks/useHistoryContext'
import { doneDaysByHabit } from '../../utils/habitDays'
import { logicalDayKey } from '../../utils/rollover'
import { loadSettings } from '../../utils/settings'

const NO_DAYS = new Set()

// baseline: every recurring task as one habit, UI/UX grows from here
export default function Habits() {
   const { taskList, taskActions } = useContext(TasksContext)
   const { history } = useHistoryContext()
   const [settingsOpen, setSettingsOpen] = useState(false)
   const [adding, setAdding] = useState(false)
   const { rolloverHour } = loadSettings()
   const today = logicalDayKey(new Date(), rolloverHour)
   const doneByHabit = doneDaysByHabit(history, rolloverHour)

   const habits = groupHabits(taskList)
   const runningHabits = sortHabits(habits, today)
   const openToday = runningHabits.filter(habit => habit.task.list === ACTIVE)
   const others = runningHabits.filter(habit => habit.task.list !== ACTIVE)

   const renderRow = habit => (
      <HabitRow key={habit.id} habit={habit} today={today}
         doneDays={doneByHabit.get(habit.id) ?? NO_DAYS}
         onEdit={() => taskActions.setEditingTaskId(habit.task.id)}
         toggleDone={taskActions.toggleDone}
         toggleHabitDay={taskActions.toggleHabitDay}
         changeHabitRhythm={taskActions.changeHabitRhythm} />
   )

   // folded section, only there when it has habits
   const renderResting = (label, list) => {
      const resting = habits.filter(habit => habit.task.list === list)
      return resting.length > 0 &&
         <CollapsableDiv label={`${label} (${resting.length})`}>
            <div className='flex flex-col gap-2 pb-2'>
               {resting.map(habit =>
                  <RestingHabitRow key={habit.id} habit={habit} resumeHabit={taskActions.resumeHabit}
                     onEdit={() => taskActions.setEditingTaskId(habit.task.id)} />)}
            </div>
         </CollapsableDiv>
   }

   return (
      <DocWrapper header='Habits' className='w-full lg:w-1/2 xl:w-[40%] min-w-150 mx-auto'>
         <div className='flex w-full items-center justify-between mb-2'>
            <button type='button' aria-expanded={adding} onClick={() => setAdding(open => !open)}
               className={`rounded-full border-(length:--border-w) border-accent-muted px-3 py-1 text-sm font-bold text-accent-primary cursor-pointer hover:bg-accent-soft/50
                  ${adding ? 'bg-accent-soft/50' : ''}`}>
               + New habit
            </button>
            <SettingsGear label='Habits settings' open={settingsOpen} onToggle={() => setSettingsOpen(open => !open)} />
         </div>
         {settingsOpen && <HabitsSettings />}
         {adding && <NewHabit onAdd={taskActions.handleAddHabit} onClose={() => setAdding(false)} />}
         {habits.length === 0
            ? <p className='text-sm text-text-muted'>No habits yet. Add your first one with “+ New habit”, or let a task repeat (↻) in its edit view.</p>
            : <div className='flex flex-col gap-2 w-full'>
               {openToday.map(renderRow)}
               {/* a bit of air instead of a line */}
               {openToday.length > 0 && others.length > 0 && <div data-testid='habit-gap' className='h-3' />}
               {others.map(renderRow)}
               {renderResting('Paused', PAUSED)}
               {renderResting('Retired', RETIRED)}
            </div>}
      </DocWrapper>
   )
}
