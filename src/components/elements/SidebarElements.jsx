import { NavLink } from 'react-router-dom'

// 24x24 stroke icons, drawn in currentColor so they follow the link state
const ICONS = {
   home: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
   habits: <path d="M3 12h4l3-8 4 16 3-8h4" />,
   projects: <path d="M3 6a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
   backlog: <path d="M4 6h16M4 12h16M4 18h11" />,
   history: <path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l4 2" />,
   trello: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M9 7v10M15 7v6" /></>,
}

export function SidebarLink({ to, icon, children }) {
   return (
      <NavLink to={to} className="sidebarLink">
         <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor"
            strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {ICONS[icon]}
         </svg>
         {children}
      </NavLink>
   )
}

export function SidebarSection({ title, children }) {
   return (
      <nav aria-label={title} className="flex flex-col gap-1">
         <p className="px-3 mb-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-(--color-text-muted)">
            {title}
         </p>
         {children}
      </nav>
   )
}
