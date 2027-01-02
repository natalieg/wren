import { useRef, useState } from 'react'
import RhythmPicker from '../../components/tasks/RhythmPicker'
import TaskInput from '../../components/tasks/TaskInput'

// name, time and rhythm of a new habit. Stays open after adding, for the next one
export default function NewHabit({ onAdd, onClose }) {
   const [rhythm, setRhythm] = useState({ type: 'daily' })
   const inputRef = useRef(null)

   return (
      <div className='w-full mb-4 rounded-xl border-(length:--border-w) border-border-soft bg-surface p-3 flex flex-col gap-3'
         onKeyDown={e => e.key === 'Escape' && onClose()}>
         <TaskInput id='habit' ref={inputRef} placeholder='Name of the habit...' autoFocus
            onSubmit={(name, time) => onAdd(name, time, rhythm)} />
         <div className='flex items-end justify-between gap-3'>
            <RhythmPicker rhythm={rhythm} onChange={setRhythm} className='' />
            <button type='button' className='softButton' onClick={() => inputRef.current?.submit()}>Add habit</button>
         </div>
      </div>
   )
}
