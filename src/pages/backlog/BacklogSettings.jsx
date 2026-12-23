import useSettingsContext from '../../hooks/useSettingsContext'
import { Choice, PageSetting, PageSettings } from '../../components/elements/PageSettings'
import { WEEK_FROM_MONDAY, WEEK_IN_DAYS } from '../../utils/softDates'
import { SHOW_DATE, SHOW_DAY } from '../../utils/nextUpLimit'

const WEEK_OPTIONS = [
   { value: WEEK_IN_DAYS, label: 'in 7 days' },
   { value: WEEK_FROM_MONDAY, label: 'next Monday' },
]
const DAY_OPTIONS = [
   { value: SHOW_DAY, label: 'Fri' },
   { value: SHOW_DATE, label: '25.12.' },
]

// settings that only concern the backlog, right on the backlog page
export default function BacklogSettings() {
   const { settings, updateSetting } = useSettingsContext()
   const nextUp = settings.nextUpAheadDays
   const nextWeek = settings.nextWeekAheadDays

   return (
      <PageSettings>
         <PageSetting label='Next Week means' info='Tasks you put there come back to the end of ⌈Next Up⌉ that day.'>
            <Choice options={WEEK_OPTIONS} value={settings.nextWeekMode} onChange={v => updateSetting('nextWeekMode', v)} />
         </PageSetting>
         <PageSetting label='Show days as' info='From Next Week on, days always show the date too.'>
            <Choice options={DAY_OPTIONS} value={settings.backlogDayStyle} onChange={v => updateSetting('backlogDayStyle', v)} />
         </PageSetting>
         <PageSetting label='Dated tasks move up' info='Days before their date. They only ever move closer, never back.'>
            <DayStepper label='Next Up' value={nextUp} min={1} max={nextWeek - 1}
               onChange={v => updateSetting('nextUpAheadDays', v)} />
            <DayStepper label='Next Week' value={nextWeek} min={nextUp + 1} max={30}
               onChange={v => updateSetting('nextWeekAheadDays', v)} />
         </PageSetting>
      </PageSettings>
   )
}

function DayStepper({ label, value, min, max, onChange }) {
   const btn = 'size-5 grid place-items-center rounded-full text-text-secondary hover:bg-accent-soft/40 disabled:opacity-30'
   return (
      <span className='inline-flex items-center gap-1 rounded-full border-(length:--border-w) border-border-soft px-2 py-0.5 text-xs font-bold text-text-secondary'>
         {label}
         <button type='button' className={btn} disabled={value <= min} aria-label={`${label} fewer days`} onClick={() => onChange(value - 1)}>−</button>
         <span className='min-w-6 text-center text-accent-primary'>{value}d</span>
         <button type='button' className={btn} disabled={value >= max} aria-label={`${label} more days`} onClick={() => onChange(value + 1)}>+</button>
      </span>
   )
}
