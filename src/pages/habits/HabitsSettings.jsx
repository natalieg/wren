import { useState } from 'react'
import useSettingsContext from '../../hooks/useSettingsContext'
import { Choice, PageSetting, PageSettings } from '../../components/elements/PageSettings'

const OPTIONS = [
   { value: false, label: "don't count" },
   { value: true, label: 'count as postponed' },
]

const COLOR_OPTIONS = [
   { value: false, label: 'off' },
   { value: true, label: 'on' },
]

// settings that only concern habits, right on the habits page
export default function HabitsSettings() {
   const { settings, updateSetting } = useSettingsContext()
   return (
      <PageSettings>
         <PageSetting label='Left open overnight' info='A habit still open when the next day starts goes up by one, like with "Not today".'>
            <Choice options={OPTIONS} value={settings.countUnfinishedHabits} onChange={v => updateSetting('countUnfinishedHabits', v)} />
         </PageSetting>
         <PageSetting label='Counter colors' info='The postponed counter (2×) changes color from that many days on.'>
            <Choice options={COLOR_OPTIONS} value={settings.postponedColors} onChange={v => updateSetting('postponedColors', v)} />
            {settings.postponedColors && <>
               <DaysField label='Yellow' dot='bg-gold' value={settings.postponedYellow} onChange={v => updateSetting('postponedYellow', v)} />
               <DaysField label='Red' dot='bg-red-500' value={settings.postponedRed} onChange={v => updateSetting('postponedRed', v)} />
            </>}
         </PageSetting>
      </PageSettings>
   )
}

// the counter itself starts at 2
const MIN_DAYS = 2

function DaysField({ label, dot, value, onChange }) {
   // half-typed numbers stay here until the field is left
   const [draft, setDraft] = useState(null)
   const change = (e) => {
      setDraft(e.target.value)
      if (parseInt(e.target.value) >= MIN_DAYS) onChange(parseInt(e.target.value))
   }
   return (
      <span className='inline-flex items-center gap-1' data-tip={`${label} from ${value} days on`}>
         <span className={`size-3 rounded-full ${dot}`} />
         <input type='number' min={MIN_DAYS} aria-label={`${label} from`} value={draft ?? value} onChange={change} onBlur={() => setDraft(null)}
            className='w-12 px-1.5 py-0.5 rounded-md border border-border-soft bg-surface text-xs font-bold' />
      </span>
   )
}
