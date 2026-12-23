const ICONS = {
   clock: <><circle cx='9' cy='9' r='7' /><path d='M9 5v4l3 2' /></>,
   calendar: <><rect x='2' y='3.5' width='14' height='12.5' rx='3' /><path d='M2 7.5h14M6 1.8v3M12 1.8v3' /></>,
   repeat: <path d='M3 8a5 5 0 0 1 5-4h6M11.5 1.500 14 4l-2.500 2.500M15 10a5 5 0 0 1-5 4H4M6.500 16.500 4 14l2.500-2.500' />,
}

/** One setting in the edit modal: reads as plain text, a click opens its options below.
 * quiet = nothing is set. Without children there's nothing to open. A new option is a new RailItem. */
export default function RailItem({ icon, label, value, hint, quiet = false, isOpen, onToggle, children }) {
   const content = <>
      <svg width='17' height='17' viewBox='0 0 18 18' fill='none' stroke='currentColor' strokeWidth='1.6' strokeLinecap='round'
         strokeLinejoin='round' aria-hidden='true' className={`shrink-0 ${quiet ? 'text-text-muted' : 'text-accent-primary'}`}>
         {ICONS[icon]}
      </svg>
      <span className={quiet ? 'text-text-secondary' : ''}>{value}</span>
      {hint && <span className='text-xs text-text-secondary whitespace-nowrap'>{hint}</span>}
   </>
   const row = 'flex items-center gap-2 w-full min-h-9 text-left text-sm font-medium'

   if (!children) return <div className={row}>{content}</div>
   return (
      <div>
         <button type='button' aria-label={`${label}: ${value}`} aria-expanded={isOpen} onClick={onToggle}
            className={`${row} cursor-pointer hover:text-accent-primary`}>{content}</button>
         {isOpen && <div className='flex flex-col gap-2 pt-1 pb-3'>{children}</div>}
      </div>
   )
}
