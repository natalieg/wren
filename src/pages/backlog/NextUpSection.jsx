import { useDndContext } from '@dnd-kit/core'
import TaskGroup from '../../components/tasks/TaskGroup'
import TaskDropZone from '../../components/tasks/TaskDropZone'
import { BACKLOG, NEXTUP } from '../../utils/constants'
import { sumMinutes, dayLabel, dayName } from '../../utils/nextUpLimit'
import { isRecurring } from '../../utils/recurring'
import { formatTime } from '../../utils/formatTime'
import LimitControl from './LimitControl'

const groupId = `${BACKLOG}:${NEXTUP}`

// Next Up as "Tomorrow" box plus the waiting rest. Both are one list in the data,
// so dragging across the box edge just reorders and decides what comes tomorrow.
export default function NextUpSection({ plan, taskActions, renderChip }) {
   const { coming, ifDone, openToday, openMinutes, waiting, over, lastDay, mode, limit, setLimit, dayStyle, today, tomorrow, bumpToWaiting, skipHabit, hiddenHabits } = plan
   const overfull = over && !!limit

   const arrowBtn = (label, onClick, hoverOnly) => (
      <button type='button' aria-label={label} data-tip={label}
         className={`size-6 rounded-full text-text-secondary hover:bg-accent-soft hover:text-accent-primary
            ${hoverOnly ? 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100' : ''}`}
         onClick={(e) => { e.stopPropagation(); onClick() }}>
         ↓
      </button>
   )

   // ↓ in the box: a habit can always skip tomorrow, a task only when the box is overfull
   const renderBoxExtra = (task) => (
      <>
         {renderChip(task)}
         {isRecurring(task)
            ? arrowBtn('Not tomorrow', () => skipHabit(task.id), true)
            : overfull && arrowBtn('Back to waiting', () => bumpToWaiting(task.id), false)}
      </>
   )
   // a task from outside the box hovering a box row would land tomorrow
   const { active, over: dragOver } = useDndContext()
   const targetsBox = !!active && !!dragOver && !coming.some(t => t.id === active.id) && coming.some(t => t.id === dragOver.id)

   return (
      <TaskDropZone groupId={groupId} tasks={[...coming, ...waiting]} className='flex flex-col gap-3'>
         <div className={`rounded-xl border-2 p-3 flex flex-col gap-2 transition-colors duration-(--dur-fast)
            ${targetsBox ? 'border-accent-primary bg-accent-soft/60' : 'border-accent-muted bg-accent-soft/30'}`}>
            <div className='flex flex-wrap items-center justify-between gap-2 px-1'>
               <div className='flex flex-wrap items-baseline gap-x-3'>
                  <h3 className='font-title text-base text-accent-primary'>Tomorrow · {dayName(tomorrow, today, dayStyle)}</h3>
                  <span className='text-sm text-text-secondary'>
                     {coming.length} tasks · {formatTime(sumMinutes(coming))}
                     {hiddenHabits > 0 && ` · +${hiddenHabits} habit${hiddenHabits > 1 ? 's' : ''}`}
                  </span>
               </div>
               <LimitControl mode={mode} limit={limit} onChange={setLimit} />
            </div>
            {openToday > 0 && <p className='px-1 text-xs text-text-secondary'>{openToday} still open today · {formatTime(openMinutes)}</p>}
            <TaskGroup tasks={coming.filter(t => !ifDone.includes(t))} groupId={groupId} {...taskActions} showEstimate={false} renderExtra={renderBoxExtra} placeholder={false} />
            {ifDone.length > 0 && <>
               <div className='flex items-center gap-2 px-1 text-xs text-text-secondary'>
                  Finish today&apos;s tasks to schedule these for tomorrow
                  <span className='flex-1 border-t border-dashed border-accent-muted' />
               </div>
               <div className='opacity-60'>
                  <TaskGroup tasks={ifDone} groupId={groupId} {...taskActions} showEstimate={false} renderExtra={renderBoxExtra} placeholder={false} />
               </div>
            </>}
            {coming.length === 0 &&
               <p className='text-sm text-text-secondary text-center py-1'>Nothing from the backlog tomorrow.</p>}
            {overfull &&
               <p className='text-sm text-failure text-center'>Over the limit · ↓ moves a task back to waiting</p>}
         </div>
         {waiting.length > 0 &&
            <div className='flex flex-col gap-1'>
               <div className='flex flex-wrap items-baseline justify-between gap-2 px-1 text-sm text-text-secondary'>
                  <span className='font-bold'>waiting</span>
                  <span>{waiting.length} tasks · {formatTime(sumMinutes(waiting))} · all through by {dayLabel(lastDay, today, dayStyle)}</span>
               </div>
               <TaskGroup tasks={waiting} groupId={groupId} {...taskActions} showEstimate={false} renderExtra={renderChip} placeholder={false} />
            </div>}
      </TaskDropZone>
   )
}
