// ↑ adds to the top of a list, ↓ to the bottom.
// Sits inside an input's right edge: needs a `relative` parent and `pr-11` on the input
export default function PlacementButton({ atTop, onChange }) {
   const label = atTop ? 'Adding to top' : 'Adding to bottom'
   return (
      <button type='button'
         className='absolute right-1.5 top-1/2 -translate-y-1/2 size-7 rounded-sm bg-border-soft text-text-primary hover:bg-accent-muted cursor-pointer select-none'
         data-tip={label} aria-label={label}
         onClick={() => onChange(!atTop)}>
         {atTop ? '↑' : '↓'}
      </button>
   )
}
