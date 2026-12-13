import { habitStrip } from '../../utils/habitDays'
import { WEEKDAYS } from '../../utils/recurring'
import { weekdayOf } from '../../utils/rollover'

const LOOK = {
   done: { glyph: '✦', className: 'text-accent-primary', label: 'done' },
   open: { glyph: '✧', className: 'text-accent-primary', label: 'open' },
   missed: { glyph: '✧', className: 'text-text-muted', label: 'missed' },
   rest: { glyph: '·', className: 'text-text-muted opacity-60', label: 'rest day' },
}

const dayTitle = (day) => {
   const [, month, date] = day.split('-')
   const name = WEEKDAYS.find(w => w.day === weekdayOf(day)).name
   return `${name} ${date}.${month}.`
}

// last 7 days of one habit; clicking ticks the day, today works like the checkbox
export default function HabitStrip({ doneDays, rhythm, today, startDate, onToggleToday, onToggleDay }) {
   const handleClick = (e, day, isToday) => {
      e.stopPropagation()
      if (isToday) onToggleToday()
      else onToggleDay(day)
   }

   return (
      <span className='flex gap-0.5 text-sm leading-none'>
         {habitStrip(doneDays, rhythm, today, { startDate }).map(({ day, isToday, state }) => (
            <button type='button' key={day} title={`${dayTitle(day)} · ${LOOK[state].label}`}
               onClick={e => handleClick(e, day, isToday)}
               className={`w-3.5 text-center pb-0.5 cursor-pointer hover:scale-125 transition-transform ${LOOK[state].className} ${isToday ? 'border-b border-accent-primary' : ''}`}>
               {LOOK[state].glyph}
            </button>
         ))}
      </span>
   )
}
