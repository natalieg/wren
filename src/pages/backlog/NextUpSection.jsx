import TaskGroup from '../../components/tasks/TaskGroup'
import TaskDropZone from '../../components/tasks/TaskDropZone'
import { BACKLOG, NEXTUP } from '../../utils/constants'
import { sumMinutes, dayLabel } from '../../utils/nextUpLimit'
import { formatTime, formatDayMonth } from '../../utils/formatTime'
import LimitControl from './LimitControl'

const groupId = `${BACKLOG}:${NEXTUP}`

// Next Up as "Tomorrow" box plus the waiting rest. Both are one list in the data,
// so dragging across the box edge just reorders and decides what comes tomorrow.
export default function NextUpSection({ plan, taskActions, renderChip }) {
   const { coming, waiting, over, lastDay, mode, limit, setLimit, today, tomorrow } = plan

   return (
      <TaskDropZone groupId={groupId} tasks={[...coming, ...waiting]} className='flex flex-col gap-3'>
         <div className='rounded-xl border-2 border-accent-muted bg-accent-soft/30 p-3 flex flex-col gap-2'>
            <div className='flex flex-wrap items-center justify-between gap-2 px-1'>
               <div className='flex flex-wrap items-baseline gap-x-3'>
                  <h3 className='font-title text-base text-accent-primary'>Tomorrow · {formatDayMonth(new Date(`${tomorrow}T12:00`))}</h3>
                  <span className='text-sm text-text-secondary'>{coming.length} tasks · {formatTime(sumMinutes(coming))}</span>
               </div>
               <LimitControl mode={mode} limit={limit} onChange={setLimit} />
            </div>
            <TaskGroup tasks={coming} groupId={groupId} {...taskActions} showEstimate={false} renderExtra={renderChip} placeholder={false} />
            {coming.length === 0 &&
               <p className='text-sm text-text-secondary text-center py-1'>Nothing from the backlog tomorrow.</p>}
            {over && !!limit &&
               <p className='text-sm text-failure text-center'>Your dated tasks alone are over the limit. They still come, nothing else from Next Up.</p>}
         </div>
         {waiting.length > 0 &&
            <div className='flex flex-col gap-1'>
               <div className='flex flex-wrap items-baseline justify-between gap-2 px-1 text-sm text-text-secondary'>
                  <span className='font-bold'>waiting</span>
                  <span>{waiting.length} tasks · {formatTime(sumMinutes(waiting))} · all through by {dayLabel(lastDay, today)}</span>
               </div>
               <TaskGroup tasks={waiting} groupId={groupId} {...taskActions} showEstimate={false} renderExtra={renderChip} placeholder={false} />
            </div>}
      </TaskDropZone>
   )
}
