import { useDndContext } from '@dnd-kit/core'
import TaskItem from '../../components/tasks/TaskItem'
import { dayLabel } from '../../utils/nextUpLimit'

// dragged row, plus a note when the drop would move its fixed date
export default function DragPreview({ task, taskActions, dropDateFor, today, dayStyle }) {
   const { over } = useDndContext()
   const newDate = over ? dropDateFor(task.id, over.id) : null

   return (
      <div className='relative'>
         <TaskItem task={task} {...taskActions} showEstimate={false} />
         {newDate &&
            <span className='absolute -top-3 right-2 rounded-full bg-accent-primary px-2 text-xs font-bold text-white shadow-md'>
               date → {dayLabel(newDate, today, dayStyle)}
            </span>}
      </div>
   )
}
