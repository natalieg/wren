import CollapsableDiv from '../CollapsableDiv'
import TaskDropZone from './TaskDropZone'
import TaskGroup from './TaskGroup'

// A collapsible list that stays a drop target while collapsed — drag onto the closed
// section, it frames itself, drop, done. Two things it deliberately does not do:
// open during a drag (reflowing the page under a held task loses your scroll position),
// or appear only when it has tasks. Anything that changes the layout at drag start
// invalidates the position dnd-kit measured, and the preview sits offset from the
// cursor for the rest of the drag — so an empty section renders its header anyway.
export default function TaskSection({ label, tasks, groupId, collapseAction, showEstimate, showProjectName, defaultOpen, taskActions, icon, ruled, children }) {
    // passing an icon swaps the ornamental divider for a plain card row: icon, label, count, chevron
    const renderHeader = icon && ((open) => (
        <div className={`sectionToggle ${ruled ? 'ruled' : ''} ${open ? 'isOpen' : ''}`}>
            <span aria-hidden='true' className='w-4 text-center'>{icon}</span>
            <span className='sectionTitle'>{label}</span>
            <span className='sectionCount'>{tasks.length}</span>
            <span aria-hidden='true' className={`ml-auto transition-transform duration-(--dur-base) ${open ? 'rotate-180' : ''}`}>
                <svg viewBox='0 0 24 24' className='size-4' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
                    <path d='m6 9 6 6 6-6' />
                </svg>
            </span>
        </div>
    ))
    return (
        <TaskDropZone groupId={groupId} tasks={tasks}>
            <CollapsableDiv label={`${label} (${tasks.length})`} collapseAction={collapseAction} defaultOpen={defaultOpen} renderHeader={renderHeader}>
                <TaskGroup tasks={tasks} groupId={groupId} {...taskActions} showEstimate={showEstimate} showProjectName={showProjectName} />
                {children}
            </CollapsableDiv>
        </TaskDropZone>
    )
}
