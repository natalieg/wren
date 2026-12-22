import { useRef } from 'react'
import { isRecurring } from '../../utils/recurring'
import { addDays } from '../../utils/rollover'
import { dayLabel } from '../../utils/nextUpLimit'

const base = 'whitespace-nowrap rounded-full border-(length:--border-w) px-2 text-xs select-none cursor-pointer'
const looks = {
   tomorrow: `${base} border-accent-primary bg-accent-primary text-white`,
   fixed: `${base} border-accent-muted bg-accent-soft/40 text-accent-primary font-bold`,
   forecast: `${base} border-dashed border-accent-muted text-text-secondary`,
   empty: `${base} border-border-soft text-text-muted opacity-0 group-hover:opacity-100 focus-visible:opacity-100`,
}

// date chip on a backlog row: fixed date, forecast (~) or a hidden "from…"; click opens the date picker
export default function DateChip({ task, today, forecastDay, onSetDate }) {
   const inputRef = useRef(null)
   const date = task.backlog?.activationDate
   const soft = task.backlog?.softDate
   // a habit has no forecast, it skips the limit
   const forecast = isRecurring(task) ? null : forecastDay
   const tomorrow = addDays(today, 1)

   const [look, label, tip] = date
      ? [date === tomorrow ? 'tomorrow' : 'fixed', date === tomorrow ? 'tomorrow' : `from ${dayLabel(date, today)}`, 'Fixed date, click to change']
      : soft
         ? ['forecast', `back ${dayLabel(soft, today)}`, 'Back in Next Up that day, click to fix a date instead']
      : forecast
         ? ['forecast', `~${dayLabel(forecast, today)}`, 'Expected day with the current limit, click to fix a date']
         : ['empty', 'from…', 'Set a date']

   const open = (e) => {
      e.stopPropagation()
      inputRef.current?.showPicker?.()
   }

   return (
      <span className='relative'>
         <button type='button' className={looks[look]} data-tip={tip} onClick={open}>{label}</button>
         <input ref={inputRef} type='date' tabIndex={-1} aria-hidden='true'
            className='absolute left-0 bottom-0 w-0 h-0 opacity-0 pointer-events-none'
            min={tomorrow} value={date ?? ''}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => onSetDate(task.id, e.target.value || null)} />
      </span>
   )
}
