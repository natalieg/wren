import { useEffect, useRef, useState } from 'react'
import useProjectsContext from '../../../hooks/useProjectsContext'
import Input from '../../../components/elements/Input'
import { parseHours } from '../../../utils/formatTime'

const DEFAULT_HOURS = 2
// a block shorter than half an hour makes no sense
const MIN_HOURS = 0.5
// arrow keys and scroll wheel
const STEP_HOURS = 0.1
// scroll distance for one step: one notch of a mouse wheel passes it, a trackpad has to travel
const WHEEL_STEP = 40

const stepHours = (hours, change) => {
   const current = parseHours(hours)
   const base = isNaN(current) ? DEFAULT_HOURS : current
   // rounded, or adding tenths shows 2.3000000000000003
   return String(Math.max(Math.round((base + change) * 100) / 100, MIN_HOURS))
}

// same shape as TaskInput: a project name binds the block to that project, any other name is a free topic block
export default function BlockInput({ onSubmit }) {
   const { projects } = useProjectsContext()
   const [name, setName] = useState('')
   // raw text, parsed on submit — a number field drops "1." mid-typing and can't take a comma
   const [hours, setHours] = useState(String(DEFAULT_HOURS))
   const [atTop, setAtTop] = useState(false)
   const project = projects.find(p => p.name.trim().toLowerCase() === name.trim().toLowerCase())

   const submit = () => {
      const parsed = parseHours(hours)
      if (!name.trim()) return
      const safeHours = isNaN(parsed) ? DEFAULT_HOURS : Math.max(parsed, MIN_HOURS)
      onSubmit(project?.id, project?.name ?? name.trim(), Math.round(safeHours * 60), { atTop })
      setName('')
      setHours(String(DEFAULT_HOURS))
   }

   const handleKeyDown = (e) => e.key === 'Enter' && submit()

   // arrow keys step like the number field did
   const handleHoursKeyDown = (e) => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return handleKeyDown(e)
      e.preventDefault()
      setHours(h => stepHours(h, e.key === 'ArrowUp' ? STEP_HOURS : -STEP_HOURS))
   }

   // the wheel steps too, but only in the focused field, like the minutes field.
   // Added by hand because React's onWheel is passive and can't stop the page from scrolling
   const hoursRef = useRef(null)
   useEffect(() => {
      const input = hoursRef.current
      let travelled = 0
      const onWheel = (e) => {
         if (document.activeElement !== input) return
         e.preventDefault()
         travelled += e.deltaY
         if (Math.abs(travelled) < WHEEL_STEP) return
         const change = travelled < 0 ? STEP_HOURS : -STEP_HOURS
         travelled = 0
         setHours(h => stepHours(h, change))
      }
      input.addEventListener('wheel', onWheel, { passive: false })
      return () => input.removeEventListener('wheel', onWheel)
   }, [])

   return (
      <div className='flex gap-2 w-full items-center'>
         <div className='relative w-full'>
            <Input placeholder='Project or topic...' list='blockProjects' className='pr-11'
               value={name} onChange={(e) => setName(e.target.value)} onKeyDown={handleKeyDown} />
            <button type='button'
               className='absolute right-1.5 top-1/2 -translate-y-1/2 size-7 rounded-sm bg-border-soft text-text-primary hover:bg-accent-muted cursor-pointer select-none'
               title={atTop ? 'Adding to top' : 'Adding to bottom'}
               onClick={() => setAtTop(!atTop)}>
               {atTop ? '↑' : '↓'}
            </button>
         </div>
         <datalist id='blockProjects'>
            {projects.map(p => <option key={p.id} value={p.name} />)}
         </datalist>
         {/* hours, the unit sits inside the field so it reads like "2 h" */}
         <div className='relative shrink-0'>
            <Input ref={hoursRef} width='w-20' value={hours} className='pr-7 text-right font-semibold'
               onChange={(e) => setHours(e.target.value)}
               onKeyDown={handleHoursKeyDown} />
            <span className='absolute right-3 top-1/2 -translate-y-1/2 text-text-muted text-sm pointer-events-none'>h</span>
         </div>
      </div>
   )
}
