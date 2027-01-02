import { WEEKDAYS } from '../../utils/recurring'
import ChipGroup from '../elements/ChipGroup'
import { InfoTip } from '../elements/PageSettings'
import { chipClass } from '../elements/chipStyles'

const MODES = [
   { value: 'daily', label: 'daily' },
   { value: 'everyN', label: 'every x days' },
   { value: 'weekdays', label: 'weekdays' },
]
const ONCE = { value: 'once', label: 'once' }

// changes apply right away, like the settings page. withOnce adds "doesn't repeat" as { type: 'once' }
export default function RhythmPicker({ rhythm, onChange, withOnce = false, className = 'px-4 py-3' }) {
   const pickMode = (type) => {
      if (type === 'everyN') onChange({ type, n: 2 })
      else if (type === 'weekdays') onChange({ type, days: [1, 3, 5] })
      else onChange({ type })
   }

   const toggleDay = (day) => {
      const days = rhythm.days.includes(day) ? rhythm.days.filter(d => d !== day) : [...rhythm.days, day]
      if (days.length > 0) onChange({ ...rhythm, days })
   }

   return (
      <div className={`flex flex-col gap-2 ${className}`} onClick={e => e.stopPropagation()}>
         <ChipGroup label='Repeat' options={withOnce ? [ONCE, ...MODES] : MODES} value={rhythm.type} onChange={pickMode} />
         {rhythm.type === 'everyN' && (
            <div className='flex items-center gap-2 text-sm'>
               <label className='flex items-center gap-2'>
                  every
                  <input type='number' min={2} step={1} value={rhythm.n}
                     onChange={e => onChange({ ...rhythm, n: Math.max(2, parseInt(e.target.value) || 2) })}
                     className='w-14 px-2 py-0.5 rounded-md border border-border-soft bg-surface' />
                  days
               </label>
               <InfoTip text='Counted from the last time it was done' />
            </div>
         )}
         {rhythm.type === 'weekdays' && (
            <div className='flex flex-wrap gap-1'>
               {WEEKDAYS.map(w => (
                  <button key={w.day} type='button' className={chipClass(rhythm.days.includes(w.day))}
                     onClick={() => toggleDay(w.day)}>{w.name}</button>
               ))}
            </div>
         )}
      </div>
   )
}
