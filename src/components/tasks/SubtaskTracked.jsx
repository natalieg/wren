import { useState } from 'react'
import { formatTimeWithSeconds } from '../../utils/formatTime'
import StepInput from '../elements/StepInput'

// '25' = minutes, '1:30' = minutes and seconds, null when it's neither
function parseTracked(text) {
   const match = text.trim().match(/^(\d+)(?::([0-5]?\d))?$/)
   return match && Number(match[1]) * 60 + Number(match[2] ?? 0)
}

/** Tracked time of a subtask, a click makes it editable. Read-only while its timer runs.
 * onChange(seconds) saves when leaving the field, onDraft tells what's typed until then (null = nothing). */
export default function SubtaskTracked({ label, seconds, isRunning, onChange, onDraft }) {
   const [draft, setDraftText] = useState(null)
   const setDraft = (text) => {
      setDraftText(text)
      onDraft?.(text?.trim() === '' ? 0 : text && parseTracked(text))
   }
   const text = formatTimeWithSeconds(seconds)
   if (isRunning) return <span className='text-xs text-text-secondary tnum'>{text} ▴</span>

   const save = () => {
      const next = draft.trim() === '' ? 0 : parseTracked(draft)
      if (next !== null && next !== seconds) onChange(next)
      setDraft(null)
   }
   // lands on full minutes: 1:30 goes up to 2:00 or down to 1:00
   const stepBy = (direction) => {
      const minutes = (parseTracked(draft) ?? 0) / 60
      const next = direction > 0 ? Math.floor(minutes) + 1 : Math.max(Math.ceil(minutes) - 1, 0)
      setDraft(formatTimeWithSeconds(next * 60))
   }
   if (draft !== null) return (
      <StepInput autoFocus onStep={stepBy} aria-label={`Tracked time for ${label}`} value={draft} placeholder='min'
         className='w-14 rounded-sm bg-bg-base px-1 text-right text-xs outline-none tnum'
         onFocus={(e) => e.target.select()} onChange={(e) => setDraft(e.target.value)} onBlur={save}
         onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} />
   )
   return (
      <button type='button' aria-label={`Edit tracked time for ${label}`} data-tip='Edit tracked time' onClick={() => setDraft(seconds ? text : '')}
         // nothing tracked yet: only there when the row is
         className={`text-xs text-text-secondary tnum cursor-pointer hover:text-accent-primary
            ${seconds ? '' : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'}`}>
         {text} ▴
      </button>
   )
}
