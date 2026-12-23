// own file, exporting it from ChipGroup would break React Fast Refresh
export const chipClass = (active) =>
   `px-3 py-0.5 rounded-md text-xs border transition-colors cursor-pointer ${active
      ? 'bg-accent-muted border-accent-muted'
      : 'border-border-soft hover:border-accent-muted'}`
