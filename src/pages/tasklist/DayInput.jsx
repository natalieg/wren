import { useState } from 'react'
import TaskInput from '../../components/tasks/TaskInput'
import BlockInput from './timeblock/BlockInput'
import BufferChip from './BufferChip'

const modes = [
   { value: 'task', icon: '☰', title: 'Add a task' },
   { value: 'block', icon: '▦', title: 'Add a time block' },
]

function ModeSwitch({ mode, onChange }) {
   return (
      <div role='group' aria-label='What to add'
         className='flex shrink-0 gap-1 p-1 rounded-md border border-gold/45 bg-gold/10'>
         {modes.map(({ value, icon, title }) =>
            <button key={value} type='button' data-tip={title} aria-label={title}
               aria-pressed={mode === value} onClick={() => onChange(value)}
               className='w-9 h-10.5 rounded-sm text-lg cursor-pointer hover:bg-gold/25 aria-pressed:bg-gold/70'>
               {icon}
            </button>)}
      </div>
   )
}

// the day list's add row: a task or a time block — both one row high, so switching doesn't jump
export default function DayInput({ onAddTask, onAddBlock }) {
   const [mode, setMode] = useState('task')
   // lives here so the arrow keeps its position when switching between task and block
   const [atTop, setAtTop] = useState(false)
   const placement = { atTop, onAtTopChange: setAtTop }

   return (
      // [&_.input]:h-13 makes the fields as high as the switch, only in this row
      <div className='flex gap-1.5 items-center w-full [&_.input]:h-13'>
         <ModeSwitch mode={mode} onChange={setMode} />
         {mode === 'task'
            ? <TaskInput id='main' onSubmit={onAddTask} {...placement} />
            : <BlockInput onSubmit={onAddBlock} {...placement} />}
         <BufferChip />
      </div>
   )
}
