import { useRef, useState } from 'react'
import useWheelStep from '../../hooks/useWheelStep'
import { formatDuration, parseDuration } from '../../utils/formatTime'
import Input from './Input'

// one step of the arrow keys or the mouse wheel, in minutes
const STEPS = { min: 1, h: 15 }

/** Time field. The value is always minutes, clicking the unit only changes how they are shown. */
export default function DurationInput({ minutes, onChange, onEnter, defaultUnit = 'min', min = 0, step }) {
   const [unit, setUnit] = useState(defaultUnit)
   // raw text while typing, so "1." or an empty field don't get corrected right away. null: show `minutes`
   const [draft, setDraft] = useState(null)
   const inputRef = useRef(null)
   const otherUnit = unit === 'min' ? 'h' : 'min'

   const handleChange = (e) => {
      setDraft(e.target.value)
      const typed = parseDuration(e.target.value, unit)
      // nonsense keeps the last real value, it comes back when leaving the field
      if (!isNaN(typed)) onChange(Math.max(typed, min))
   }

   // lands on full steps: 20 min goes up to 30 or down to 15, not to 35 or 5
   const stepBy = (direction) => {
      const size = step ?? STEPS[unit]
      const next = direction > 0 ? Math.floor(minutes / size) + 1 : Math.ceil(minutes / size) - 1
      setDraft(null)
      onChange(Math.max(next * size, min))
   }
   useWheelStep(inputRef, stepBy)

   const handleKeyDown = (e) => {
      if (e.key === 'Enter') return onEnter()
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
      e.preventDefault()
      stepBy(e.key === 'ArrowUp' ? 1 : -1)
   }

   const switchUnit = () => {
      setDraft(null)
      setUnit(otherUnit)
   }

   return (
      <div className='relative shrink-0'>
         <Input ref={inputRef} width='w-20' className='pr-10 text-right font-semibold'
            aria-label='Time' inputMode='decimal' placeholder=''
            value={draft ?? formatDuration(minutes, unit)}
            onChange={handleChange} onKeyDown={handleKeyDown} onBlur={() => setDraft(null)} />
         <button type='button' data-tip={`Show in ${otherUnit}`} onClick={switchUnit}
            className='absolute right-1 top-1/2 -translate-y-1/2 w-8 py-1 rounded-sm text-sm text-text-muted
               hover:text-text-primary hover:bg-border-soft cursor-pointer select-none'>
            {unit}
         </button>
      </div>
   )
}
