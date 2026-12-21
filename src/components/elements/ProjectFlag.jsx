// marks a real project, so it can't be mistaken for free text. onRemove adds the ✕
export default function ProjectFlag({ name, onRemove, className = '' }) {
   return (
      <span className={`inline-flex items-center gap-1 min-w-0 px-2 py-0.5 rounded-sm select-none
         border border-accent-muted bg-accent-soft text-text-primary ${className}`}>
         <span className='truncate'>{name}</span>
         {onRemove &&
            <button type='button' aria-label='Remove project' data-tip='Remove project' data-key='Backspace'
               className='shrink-0 px-1 text-text-muted hover:text-text-primary cursor-pointer'
               onClick={onRemove}>
               ✕
            </button>}
      </span>
   )
}
