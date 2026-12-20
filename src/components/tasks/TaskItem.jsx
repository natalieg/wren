import { useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import ConfirmModal from '../elements/ConfirmModal'
import { isRecurring, toggledRecurring } from '../../utils/recurring'
import Checkbox from '../elements/Checkbox'
import SimpleTag from '../elements/SimpleTag'
import { formatClockTime } from '../../utils/formatTime'
import PlayBtn from '../elements/PlayBtn'
import TimeFlag from '../elements/TimeFlag'
import { BACKLOG, DONE, NEXTUP } from '../../utils/constants'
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

// TODO add right click menu for actions, including keyboard shortcut information
// TODO add context menu for backlog actions
export default function TaskItem({ index, task, toggleDone, onDelete, moveTaskToList, startTracking, stopTracking, runningTaskId, trackedSeconds, showEstimate, showProjectName = true, setEditingTaskId, handleFieldChange, dragProps, isDragging }) {
   const { id, notes, trackedTime, estimate, finishedTimestamp, possibleEstimate } = task
   // a finished time block shows its general time only, its duration was never work done
   const label = isBlock(task) ? `▦ ${task.label}` : task.label
   const time = isBlock(task) ? 0 : task.time
   const done = task.list === DONE
   const isTracking = id === runningTaskId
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
         className={`group task-wrapper task-row hover:bg-accent-soft/30 rounded-md py-1 px-2 flex items-center
        ${isDragging ? 'bg-gradient-mutewarm' : ''}
        ${isTracking ? 'bg-gradient-softer is-tracking' : ''}`}>
         {/* only the day page shows this, in the card's left margin (tasklist.css) */}
         {handleFieldChange && !isBlock(task) &&
            <button type='button' aria-label='Recurring' aria-pressed={isRecurring(task)}
               title={isRecurring(task) ? 'Recurring — click to switch off' : 'Make recurring'}
               className='rowRecur hidden'
               onClick={(e) => { e.stopPropagation(); handleFieldChange(id, 'recurring', toggledRecurring(task)) }}>
               ↻
            </button>}
         <div className='group task-item task-border task-hover flex flex-1 min-w-0 justify-between'
            data-task-id={id}
            data-task-context='tasks'
            onClick={() => setEditingTaskId(id)}>
            <Checkbox id={id} onToggle={toggleDone} checked={done} />
            {notes && notes?.length > 0 && <CompactCheckboxCount text={notes} />}
            {/* Recurring */}
            {task.recurring?.active && <span className='recurringTag'><SimpleTag value="↻" /></span>}
            {/* Pinned start time, pink when the task before overruns into it */}
            {task.pinned &&
               <span className={`text-sm whitespace-nowrap select-none mr-2 ${task.pinConflict ? 'text-failure' : 'text-text-secondary'}`}
                  title={task.pinConflict ? 'Previous task runs into this one' : 'Fixed start time'}>
                  📌 {formatClockTime(task.pinnedAt)}
               </span>}
            {/* label */}
            <div className='select-none w-full'>
               <span className={done ? 'line-through text-text-muted' : 'text-text-primary'}>
                  {label}
               </span>
               {/* project name */}
               {showProjectName && project &&
                  <div className='text-[10px] text-text-muted/90 leading-none'>
                     {project.name}
                  </div>}
            </div>
            <div className='flex gap-2 items-center'>
               {/* Time */}
               <TimeFlag tracked={(trackedTime || 0) + (isTracking ? trackedSeconds : 0)}
                  time={time} isTracking={isTracking}
                  isFinished={!!finishedTimestamp} />
               {/* finished rows keep the play slot, so the time chips stay in one column */}
               {finishedTimestamp
                  ? <span className='w-8' />
                  : <PlayBtn id={'toggleTracking_' + id}
                     onClick={handleTimeTracking}
                     showAlways={isActive && index === 0}
                     active={isTracking} />}
            </div>
         </div>
         {possibleEstimate &&
            <div className='task-clock w-20 shrink-0 ml-2 flex items-center justify-center text-center'>{formatClockTime(possibleEstimate)}</div>}
         {estimate &&
            <div className='task-clock w-20 shrink-0 ml-2 flex items-center justify-center text-center'>{formatClockTime(estimate)}</div>}
         {finishedTimestamp &&
            <div className='task-clock w-20 shrink-0 ml-2 text-text-muted/70 group-hover:text-text-secondary flex items-center justify-center text-center'>{formatClockTime(finishedTimestamp)}</div>}
         {/* always takes its slot at the end of the row, so nothing shifts on hover.
             The day page moves it into the card's margin and shows it on hover (tasklist.css) */}
         <button type='button' aria-label='Delete task' title='Delete task'
            className='rowDelete ml-1 size-7 shrink-0 rounded-full cursor-pointer text-text-muted hover:text-text-primary hover:bg-border-soft'
            onClick={handleDelete}>
            ✕
         </button>
         {confirmingDelete &&
            <ConfirmModal
               title='delete a habit?'
               message={`"${label}" is recurring. Deleting it here ends the recurrence — its settings and its ${task.recurring?.count ?? 0} completions go with it.`}
               confirmLabel='Delete habit'
               altLabel='Park for tomorrow'
               onConfirm={() => { setConfirmingDelete(false); onDelete(id) }}
               onAlt={() => { setConfirmingDelete(false); moveTaskToList(id, BACKLOG, { bucket: NEXTUP }) }}
               onCancel={() => setConfirmingDelete(false)} />}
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