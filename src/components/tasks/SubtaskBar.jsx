import { formatTime, minutesToSeconds, secondsToMinutes } from '../../utils/formatTime'
import { GENERAL } from '../../utils/subtasks'
import Bar from '../elements/Bar'

const timeText = (seconds) => seconds < 60 ? 'under 1m' : formatTime(secondsToMinutes(seconds))
const nameOf = (s) => s.id === GENERAL ? 'without a subtask' : s.label
// purple to pink, spread over however many parts there are
const colorOf = (section, index, count) => {
   const color = section.id === GENERAL ? 'var(--color-text-muted)'
      : `color-mix(in oklab, var(--color-failure) ${Math.round(index / Math.max(count - 1, 1) * 100)}%, var(--color-accent-primary))`
   return section.estimated ? `color-mix(in oklab, ${color} 40%, white)` : color
}

/** Progress of a task, split by subtask as soon as there's more than one part. sections: see timeSections.
 * Every part starts at the left edge and lies under the one before it. Side by side, the browser rounds
 * each edge on its own and the later parts jump ahead while the first one grows. */
export default function SubtaskBar({ sections, minutes }) {
   const total = sections.reduce((sum, s) => sum + s.seconds, 0)
   const planned = minutesToSeconds(minutes || 0)
   if (sections.length < 2) return <Bar percent={total / planned * 100} overflowEffect />

   const subtaskCount = sections.filter(s => s.id !== GENERAL).length
   const full = Math.max(total, planned)
   const endOf = (index) => sections.slice(0, index + 1).reduce((sum, s) => sum + s.seconds, 0)
   return (
      <div className={`bar relative isolate h-2 ${total > planned ? 'shadow-glow-intense' : ''}`}>
         {sections.map((s, i) =>
            <span key={s.id} data-tip={`${nameOf(s)} · ${timeText(s.seconds)}${s.estimated ? ' planned' : ''}`}
               className={`absolute inset-y-0 left-0 box-border ${i < sections.length - 1 ? 'border-r border-bg-base' : ''}`}
               style={{ width: `${endOf(i) / full * 100}%`, background: colorOf(s, i, subtaskCount), zIndex: sections.length - i }} />)}
      </div>
   )
}
