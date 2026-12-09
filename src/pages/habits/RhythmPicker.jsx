import { WEEKDAYS } from '../../utils/recurring'

const MODES = [
   { type: 'daily', label: 'daily' },
   { type: 'everyN', label: 'every x days' },
   { type: 'weekdays', label: 'weekdays' },
]

const chip = (active) =>
   `px-3 py-0.5 rounded-md text-xs border transition-colors ${active
      ? 'bg-accent-muted border-accent-muted'
      : 'border-border-soft hover:border-accent-muted'}`

// changes apply right away, like the settings page
export default function RhythmPicker({ rhythm, onChange }) {
   const pickMode = (type) => {
      if (type === rhythm.type) return
      if (type === 'everyN') onChange({ type, n: 2 })
      else if (type === 'weekdays') onChange({ type, days: [1, 3, 5] })
      else onChange({ type })
   }

   const toggleDay = (day) => {
      const days = rhythm.days.includes(day) ? rhythm.days.filter(d => d !== day) : [...rhythm.days, day]
      if (days.length > 0) onChange({ ...rhythm, days })
   }

   return (
      <div className='flex flex-col gap-2 px-4 py-3' onClick={e => e.stopPropagation()}>
         <div className='flex gap-2'>
            {MODES.map(m => (
               <button key={m.type} type='button' className={chip(rhythm.type === m.type)}
                  onClick={() => pickMode(m.type)}>{m.label}</button>
            ))}
         </div>
         {rhythm.type === 'everyN' && (
            <label className='flex items-center gap-2 text-sm'>
               every
               <input type='number' min={2} step={1} value={rhythm.n}
                  onChange={e => onChange({ ...rhythm, n: Math.max(2, parseInt(e.target.value) || 2) })}
                  className='w-14 px-2 py-0.5 rounded-md border border-border-soft bg-surface' />
               days, counted from the last time it was done
            </label>
         )}
         {rhythm.type === 'weekdays' && (
            <div className='flex gap-1'>
               {WEEKDAYS.map(w => (
                  <button key={w.day} type='button' className={chip(rhythm.days.includes(w.day))}
                     onClick={() => toggleDay(w.day)}>{w.name}</button>
               ))}
            </div>
         )}
      </div>
   )
}
