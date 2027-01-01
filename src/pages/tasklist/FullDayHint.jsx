// after a day change that brought nothing from Next Up, says why
export default function FullDayHint({ count, onClose }) {
   if (!count) return null
   return (
      <div role='status' className='flex items-center justify-between gap-2 rounded-md bg-accent-soft/30 px-3 py-1.5 text-sm text-text-secondary'>
         <span data-tip='Unfinished tasks count in your Next Up limit. Finish or park some, the next day brings new ones'>
            {count} {count === 1 ? 'task' : 'tasks'} left from before · nothing new from Next Up today
         </span>
         <button type='button' aria-label='Close hint' onClick={onClose}
            className='text-xs text-text-muted hover:text-text-primary cursor-pointer'>✕</button>
      </div>
   )
}
