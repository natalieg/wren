import { LIMIT_HOURS, LIMIT_TASKS } from '../../utils/nextUpLimit'

const STEP = { [LIMIT_TASKS]: 1, [LIMIT_HOURS]: 0.5 }
const MAX = { [LIMIT_TASKS]: 20, [LIMIT_HOURS]: 12 }
// a fresh start value when switching, the old number means something else in the other unit
const SWITCH_TO = { [LIMIT_TASKS]: 3, [LIMIT_HOURS]: 2 }

const roundBtn = 'size-7 rounded-full border-(length:--border-w) border-accent-muted bg-surface text-text-primary hover:border-accent-primary'

// tasks/hours switch plus −/+ for the Next Up limit, 0 shows as ∞ (no limit)
export default function LimitControl({ mode, limit, onChange }) {
   const step = STEP[mode]
   const label = !limit ? '∞' : mode === LIMIT_HOURS ? `${String(limit).replace('.', ',')}h` : limit
   const otherMode = mode === LIMIT_TASKS ? LIMIT_HOURS : LIMIT_TASKS

   return (
      <div className='flex items-center gap-1'>
         <button className='rounded-full border-(length:--border-w) border-accent-muted bg-surface px-3 py-0.5 text-xs font-bold text-accent-primary hover:border-accent-primary'
            data-tip={`Count in ${otherMode}`}
            onClick={() => onChange(otherMode, limit ? SWITCH_TO[otherMode] : 0)}>
            {mode} ⇄
         </button>
         <button className={roundBtn} aria-label='Less' onClick={() => onChange(mode, Math.max(0, limit - step))}>−</button>
         <span className='min-w-10 text-center text-sm font-bold text-accent-primary'
            data-tip={limit ? undefined : 'No limit, all of Next Up comes along'}>{label}</span>
         <button className={roundBtn} aria-label='More' onClick={() => onChange(mode, Math.min(MAX[mode], limit + step))}>+</button>
      </div>
   )
}
