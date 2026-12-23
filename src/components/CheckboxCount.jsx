import { UNCHECKED, CHECKED } from '../utils/constants'

const countOccurrences = (text, symbol) => [...(text || '')].filter(c => c === symbol).length

// real subtasks, or the checkboxes in the notes as long as there are none
export function CompactCheckboxCount({ text, subtasks }) {
   const checks = subtasks?.length ? subtasks.filter(s => s.done).length : countOccurrences(text, CHECKED)
   const combined = subtasks?.length || countOccurrences(text, UNCHECKED) + checks
   if (combined === 0) return null

   return (
      <div className='flex gap-1 text-xs'>
         <span> {checks}/{combined} </span><span>{checks === combined ? CHECKED : UNCHECKED}</span>
      </div>
   )
}
