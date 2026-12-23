import { chipClass } from './chipStyles'

/** Pick one of a few options, all visible at once. options: [{ value, label }] */
export default function ChipGroup({ label, options, value, onChange }) {
   return (
      <div role='group' aria-label={label} className='flex flex-wrap gap-1.5'>
         {options.map(o => (
            <button key={o.value} type='button' aria-pressed={o.value === value} className={chipClass(o.value === value)}
               onClick={() => o.value !== value && onChange(o.value)}>{o.label}</button>
         ))}
      </div>
   )
}
