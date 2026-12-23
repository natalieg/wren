import { useContext, useState, useRef } from 'react'
import DocWrapper from '../components/DocWrapper'
import TasksContext from '../context/TasksContext'
import TaskInput from '../components/tasks/TaskInput'
import MultiSwitchFlag from '../components/elements/MultiSwitchFlag'
import TaskGroup from '../components/tasks/TaskGroup'
import TaskDndArea from '../components/tasks/TaskDndArea'
import TaskDropZone from '../components/tasks/TaskDropZone'
import { Divider } from '../components/elements/Divider'
import { bucketOptions } from '../utils/buckets'
import { BACKLOG, NEXTUP } from '../utils/constants'
import NextUpSection from './backlog/NextUpSection'
import DateChip from './backlog/DateChip'
import DragPreview from './backlog/DragPreview'
import useNextUpPlan from './backlog/useNextUpPlan'
import BacklogSettings from './backlog/BacklogSettings'
import { isRecurring } from '../utils/recurring'

/**
 * current Buckets: NEXTUP, NEXTWEEK, SOMEDAY
 * later: 'nextMonth', 'nextQuarter',
 * @returns
 */
// TODO add shortcuts eg numbers for buckets
export default function Backlog() {
  // backlogTasks: flat list of list==='backlog' tasks, no time/estimate calc (not needed here)
  const { backlogTasks, taskActions } = useContext(TasksContext)
  const { handleAddTask, moveTaskAcrossLists } = taskActions
  const [bucket, setBucket] = useState(NEXTUP)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const taskInputRef = useRef(null)
  const plan = useNextUpPlan(backlogTasks, taskActions)

  const handleSubmit = (name, time) => {
    handleAddTask(name, time, { list: BACKLOG, bucket })
  }

  const renderDragOverlay = (id) => {
    const task = backlogTasks.find((t) => t.id === id)
    return task ? <DragPreview task={task} taskActions={taskActions} dropDateFor={plan.dropDateFor} today={plan.today} dayStyle={plan.dayStyle} /> : null
  }

  const renderChip = (task) =>
    <DateChip task={task} today={plan.today} dayStyle={plan.dayStyle} forecastDay={plan.dayOf.get(task.id)} onSetDate={plan.setDate} />

  // every bucket renders whether or not it holds anything — an empty bucket still has to
  // be a drop target, and a section that only appears once a drag starts would shift the
  // row dnd-kit just measured (see TaskDropZone)
  const renderBucketSection = ({ value, label }) => {
    const tasks = backlogTasks.filter(t => (t.backlog?.bucket ?? NEXTUP) === value && (plan.showHabits || !isRecurring(t)))
    return (
      <div key={value} className='flex flex-col gap-4'>
        <Divider label={label} />
        {value === NEXTUP
          ? <NextUpSection plan={plan} taskActions={taskActions} renderChip={renderChip} />
          : <TaskDropZone groupId={`${BACKLOG}:${value}`} tasks={tasks}>
            <TaskGroup tasks={tasks} groupId={`${BACKLOG}:${value}`} {...taskActions} showEstimate={false} renderExtra={renderChip} />
          </TaskDropZone>}
      </div>
    )
  }

  return (
    <DocWrapper header='Backlog' className='w-full lg:w-1/2 xl:w-[40%] min-w-150 mx-auto'>
      {/* settings sit in the corner, where people look for them */}
      <div className='flex w-full justify-end mb-1'>
        <button type='button' aria-label='Backlog settings' aria-expanded={settingsOpen}
          onClick={() => setSettingsOpen(open => !open)} data-tip='Backlog settings'
          className={`size-8 grid place-items-center rounded-full
            ${settingsOpen ? 'bg-accent-soft/50 text-accent-primary' : 'text-text-muted hover:text-text-secondary hover:bg-accent-soft/30'}`}>
          <svg width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.7' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
            <path d='M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z' />
            <circle cx='12' cy='12' r='3' />
          </svg>
        </button>
      </div>
      {settingsOpen && <BacklogSettings />}
      <div className='flex w-full gap-2 mx-auto mb-4 '>
        <MultiSwitchFlag options={bucketOptions} value={bucket} onChange={setBucket}
          onSubmit={() => taskInputRef.current?.submit()} rounded='rounded-md' width='w-30' />
        <TaskInput id='backlog'
          ref={taskInputRef}
          onSubmit={handleSubmit}
        />
      </div>
      {/* filters sit where they apply, right above the lists */}
      <div className='flex w-full items-center justify-start gap-3 -mt-2 mb-2'>
        <button type='button' aria-pressed={plan.showHabits} onClick={plan.toggleHabits}
          data-tip={plan.showHabits ? 'Hide habits, they still come along' : 'Show habits in the backlog'}
          className={`rounded-full border-(length:--border-w) px-3 py-0.5 text-xs font-bold
            ${plan.showHabits ? 'border-accent-muted bg-accent-soft/50 text-accent-primary' : 'border-border-soft text-text-muted hover:text-text-secondary'}`}>
          ↻ habits
        </button>
        {/* a dated task can jump buckets, so it doesn't look like it vanished */}
        <span role='status' className='text-xs font-bold text-accent-primary truncate'>{plan.notice}</span>
      </div>
      {/* one DndContext for the whole page — dragging between buckets is only possible
          inside a shared context, and each bucket is its own list */}
      <TaskDndArea onReorder={plan.reorder} onMoveAcrossLists={moveTaskAcrossLists}
        renderDragOverlay={renderDragOverlay}
        className='flex flex-col mx-auto w-full gap-6'>
        {bucketOptions.map(renderBucketSection)}
      </TaskDndArea>
    </DocWrapper>
  )
}
