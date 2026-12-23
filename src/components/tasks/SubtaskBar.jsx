import { formatTime, minutesToSeconds, secondsToMinutes } from '../../utils/formatTime'
import { GENERAL } from '../../utils/subtasks'
import Bar from '../elements/Bar'

const timeText = (seconds) => seconds < 60 ? 'under 1m' : formatTime(secondsToMinutes(seconds))
// purple to pink, spread over however many parts there are
const colorOf = (section, index, count) => section.id === GENERAL ? 'var(--color-text-muted)'
   : `color-mix(in oklab, var(--color-failure) ${Math.round(index / Math.max(count - 1, 1) * 100)}%, var(--color-accent-primary))`

// progress of a task, split by subtask as soon as there's more than one part. sections: see timeSections
export default function SubtaskBar({ sections, minutes }) {
   const total = sections.reduce((sum, s) => sum + s.seconds, 0)
   const planned = minutesToSeconds(minutes || 0)
   if (sections.length < 2) return <Bar percent={total / planned * 100} overflowEffect />

   const subtaskCount = sections.filter(s => s.id !== GENERAL).length
   const full = Math.max(total, planned)
   return (
      <div className={`bar h-2 flex gap-px ${total > planned ? 'shadow-glow-intense' : ''}`}>
         {sections.map((s, i) =>
            <span key={s.id} className={`h-full ${s.estimated ? 'opacity-40' : ''}`}
               data-tip={`${s.label} · ${timeText(s.seconds)}${s.estimated ? ' planned' : ''}`}
               style={{ width: `${s.seconds / full * 100}%`, background: colorOf(s, i, subtaskCount) }} />)}
      </div>
   )
}
