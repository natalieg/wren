import { useState } from 'react'
import TaskInput from '../../components/tasks/TaskInput'
import BlockInput from './timeblock/BlockInput'
import BufferChip from './BufferChip'

const modes = [
   { value: 'task', icon: '☰', title: 'Add a task' },
   { value: 'block', icon: '▦', title: 'Add a time block' },
]

// the day list's add row: a task as before, or a time block — both one row high, so switching doesn't jump
export default function DayInput({ onAddTask, onAddBlock }) {
   const [mode, setMode] = useState('task')
   return (
      <div className='flex gap-2 items-center w-full'>
         <div className='modeSwitch' role='group' aria-label='What to add'>
            {modes.map(m =>
               <button key={m.value} type='button' title={m.title} aria-label={m.title}
                  aria-pressed={mode === m.value} onClick={() => setMode(m.value)}>
                  {m.icon}
               </button>)}
         </div>
         {mode === 'task'
            ? <TaskInput id='main' showPlacement onSubmit={onAddTask} />
            : <BlockInput onSubmit={onAddBlock} />}
         <BufferChip />
      </div>
   )
}
