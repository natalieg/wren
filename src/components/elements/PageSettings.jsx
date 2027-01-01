// settings right on the page they belong to, opened by a SettingsGear
export function PageSettings({ children }) {
   return (
      <div className='w-full mb-4 rounded-xl border-(length:--border-w) border-border-soft bg-surface px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm'>
         {children}
      </div>
   )
}

export function PageSetting({ label, info, children }) {
   return (
      <div className='flex flex-wrap items-center gap-2'>
         <span className='text-xs font-bold uppercase tracking-wider text-text-secondary'>{label}</span>
         {info && <InfoTip text={info} />}
         {children}
      </div>
   )
}

// one of a few options, as pills
export function Choice({ options, value, onChange }) {
   return options.map(option => {
      const on = option.value === value
      return (
         <button key={option.label} type='button' aria-pressed={on} onClick={() => onChange(option.value)}
            className={`rounded-full border-(length:--border-w) px-3 py-0.5 text-xs font-bold
               ${on ? 'border-accent-muted bg-accent-soft/50 text-accent-primary' : 'border-border-soft text-text-secondary hover:text-text-primary'}`}>
            {option.label}
         </button>
      )
   })
}

// hints stay out of the way until asked for
export function InfoTip({ text }) {
   return (
      <span tabIndex={0} data-tip={text} aria-label={text}
         className='size-4 grid place-items-center rounded-full border-(length:--border-w) border-border-soft text-[10px] font-bold italic text-text-muted cursor-help hover:text-text-secondary'>
         i
      </span>
   )
}
