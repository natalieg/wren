import { useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import DeleteHabitModal from './DeleteHabitModal'
import { isRecurring } from '../../utils/recurring'
import Checkbox from '../elements/Checkbox'
import { estimateColumns } from './taskLayout'
import SimpleTag from '../elements/SimpleTag'
import { formatClockTime } from '../../utils/formatTime'
import PlayBtn from '../elements/PlayBtn'
import TimeFlag from '../elements/TimeFlag'
import { DONE } from '../../utils/constants'
import { CompactCheckboxCount } from '../CheckboxCount'
import useProjectsContext from '../../hooks/useProjectsContext'
import { isBlock } from '../../utils/blocks'

// wraps a row in dnd-kit's sortable. Only rows that are actually sortable render through
// this — the pinned running task renders TaskItem directly, so it never receives a transform
export function SortableTaskItem({ task, ...props }) {
   // the task rides along in data so a list that can't take a live move can still
   // render a placeholder with the real label on it
   const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
      useSortable({ id: task.id, data: { task } })

   const dragProps = {
      ref: setNodeRef,
      style: { transform: CSS.Translate.toString(transform), transition, touchAction: 'none' },
      ...attributes,
      ...listeners,
   }

   return <TaskItem task={task} dragProps={dragProps} isDragging={isDragging} {...props} />
}

// right click menu: TaskContextMenu, it finds the row through data-task-id
export default function TaskItem({ index, task, toggleDone, onDelete, deleteHabit, retireHabit, moveTaskToList, startTracking, stopTracking, runningTaskId, trackedSeconds, showEstimate, showProjectName = true, setEditingTaskId, dragProps, isDragging, extra }) {
   const { id, notes, trackedTime, estimate, finishedTimestamp, possibleEstimate } = task
   // a finished time block shows its general time only, its duration was never work done
   const label = isBlock(task) ? `▦ ${task.label}` : task.label
   const time = isBlock(task) ? 0 : task.time
   const done = task.list === DONE
   const isTracking = id === runningTaskId
   const runningSubtask = isTracking && task.subtasks?.find(s => s.id === task.runningSubtaskId)
   const isActive = estimate
   const { projects } = useProjectsContext()
   const project = task.project && projects.find(p => p.id === task.project)

   const handleTimeTracking = () => {
      const nowTracking = !isTracking
      if (nowTracking) {
         startTracking(id)
      } else {
         stopTracking()
      }
   }

   // confirm delete for special tasks (recurring) — otherwise delete immediately
   const [confirmingDelete, setConfirmingDelete] = useState(false)
   const needsConfirm = isRecurring(task) && !done

   const handleDelete = (e) => {
      e.stopPropagation()
      if (needsConfirm) return setConfirmingDelete(true)
      onDelete(id)
   }

   return (
      <div {...dragProps}
         className={`${showEstimate ? estimateColumns : ''} group task-wrapper hover:bg-accent-soft/30 rounded-md py-1 px-2 grid  gap-2 items-center
        ${isDragging ? 'bg-gradient-mutewarm' : ''}
        ${isTracking ? 'bg-gradient-softer' : ''}`}>
         <div className='group task-item task-border task-hover flex justify-between'
            data-task-id={id}
            data-task-context='tasks'
            onClick={() => setEditingTaskId(id)}>
            {/* data-key has to match config/taskShortcuts */}
            <Checkbox id={id} onToggle={toggleDone} checked={done}
               data-tip={done ? 'Not done after all' : 'Mark as done'} data-key={done ? undefined : 'C'} />
            <CompactCheckboxCount text={notes} subtasks={task.subtasks} />
            {/* Recurring */}
            {task.recurring?.active && <SimpleTag value="↻" />}
            {/* Pinned start time, pink when the task before overruns into it */}
            {task.pinned &&
               <span className={`text-sm whitespace-nowrap select-none mr-2 ${task.pinConflict ? 'text-failure' : 'text-text-secondary'}`}
                  data-tip={task.pinConflict ? 'Previous task runs into this one' : 'Fixed start time'}>
                  📌 {formatClockTime(task.pinnedAt)}
               </span>}
            {/* label */}
            <div className='select-none w-full'>
               <span className={done ? 'line-through text-text-muted' : 'text-text-primary'}>
                  {label}
               </span>
               {/* postponed counter, quiet and only from the 2nd time on */}
               {!done && task.postponed >= 2 &&
                  <span className='ml-2 rounded-full bg-accent-soft/40 px-1.5 text-xs font-bold text-text-secondary'
                     data-tip={`Postponed ${task.postponed} times`}>
                     {task.postponed}×
                  </span>}
               {/* project name */}
               {showProjectName && project &&
                  <div className='text-[10px] text-text-muted/90 leading-none'>
                     {project.name}
                  </div>}
               {runningSubtask &&
                  <div className='text-[11px] text-text-secondary leading-tight'>on: {runningSubtask.label}</div>}
            </div>
            <div className='flex gap-2 items-center'>
               {extra}
               {/* Time */}
               {!finishedTimestamp &&
                  <PlayBtn id={'toggleTracking_' + id}
                     onClick={handleTimeTracking}
                     showAlways={isActive && index === 0}
                     active={isTracking}
                     data-tip={isTracking ? 'Stop tracking' : 'Start tracking'} data-key='Space' />}
               <TimeFlag tracked={(trackedTime || 0) + (isTracking ? trackedSeconds : 0)}
                  time={time} isTracking={isTracking}
                  isFinished={!!finishedTimestamp} />
               {/* Delete */}
               <span className='opacity-0 group-hover:opacity-100 transition-opacity duration-(--dur-fast) ease-bounce text-text-muted
                                    hover:text-text-primary'
                  // habits can't be deleted by shortcut
                  data-tip='Delete' data-key={isRecurring(task) ? undefined : 'X'}
                  onClick={handleDelete}>
                  ✕
               </span>
            </div>
         </div>
         {possibleEstimate &&
            <div className='w-18 flex items-center justify-center text-center'>{formatClockTime(possibleEstimate)}</div>}
         {estimate &&
            <div className='w-18 flex items-center justify-center text-center'>{formatClockTime(estimate)}</div>}
         {finishedTimestamp &&
            <div className='w-18 text-text-muted/70 group-hover:text-text-secondary flex items-center justify-center text-center'>{formatClockTime(finishedTimestamp)}</div>}
         {confirmingDelete &&
            <DeleteHabitModal task={task} deleteHabit={deleteHabit} retireHabit={retireHabit} moveTaskToList={moveTaskToList}
               onClose={() => setConfirmingDelete(false)} />}
      </div>
   )
}

export function TaskItemViewOnly({ task, isTracking, trackedSeconds, onToggleTracking, toggleDone }) {
   const { label, trackedTime, time, id, done, } = task
   return (
      <div className="task-item flex justify-between items-center gap-2">
         <Checkbox id={id} onToggle={toggleDone} checked={done} />
         <span className="select-none">{label}</span>
         <div className="flex gap-2 items-center">
            <PlayBtn onClick={onToggleTracking} active={isTracking} showAlways />
            <TimeFlag tracked={(trackedTime || 0) + (isTracking ? trackedSeconds : 0)} time={time} isTracking={isTracking} />
         </div>
      </div>
   )
}