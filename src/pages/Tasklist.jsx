import { useContext, useState } from 'react'
import TaskGroup from '../components/tasks/TaskGroup'
import TaskItem from '../components/tasks/TaskItem'
import TaskDndArea from '../components/tasks/TaskDndArea'
import TaskSection from '../components/tasks/TaskSection'
import TaskDropZone from '../components/tasks/TaskDropZone'
import TimeProgress from '../components/TimeProgress'
import TasksContext from '../context/TasksContext'
import DayInput from './tasklist/DayInput'
import TimeBlock from './tasklist/timeblock/TimeBlock'
import WaitingHint from './tasklist/WaitingHint'
import TasklistSettings from './tasklist/TasklistSettings'
import SettingsGear from '../components/elements/SettingsGear'
import { ACTIVE, BACKLOG, DONE, NEXTUP } from '../utils/constants'
import { isBlock, activeBlockIds, blockIdOf } from '../utils/blocks'
import ContextMenu from '../components/elements/ContextMenu'
import Breather from './tasklist/Breather'
import FullDayHint from './tasklist/FullDayHint'
import useSettingsContext from '../hooks/useSettingsContext'
import { activeBufferMinutes, breatherEndsAt } from '../utils/buffer'

export default function Tasklist() {
   const {
      openTasks,
      nextUpTasks,
      waitingTasks,
      finishedTasks,
      taskActions,
      startedAt,
      updateActionTime,
      runningTaskId,
      trackedSeconds,
      resetStartedAt,
      heldBackCount,
      closeFullDayNote,
   } = useContext(TasksContext)
   const { settings } = useSettingsContext()
   const [menu, setMenu] = useState(null)
   const [settingsOpen, setSettingsOpen] = useState(false)
   const { handleAddTask, handleAddBlock, moveAllTasksToNextUp, deleteAllFinishedTasks, reorderTaskList, } = taskActions

   const taskActionBundle = {
      ...taskActions,
      runningTaskId,
      trackedSeconds,
   }

   // tasks inside a block render in the block, everything else is the plain day list
   const blockIds = activeBlockIds(openTasks)
   const membersOf = (blockId) => openTasks.filter((t) => blockIdOf(t, blockIds) === blockId)
   const looseTasks = openTasks.filter((t) => !blockIdOf(t, blockIds))
   const runningTask = looseTasks.find((t) => t.id === runningTaskId && !isBlock(t))
   const openTasksWithoutRunning = looseTasks.filter((t) => t !== runningTask)

   const bufferMinutes = activeBufferMinutes(settings)
   const breatherEnd = breatherEndsAt(finishedTasks, bufferMinutes)
   const nextTask = openTasks.find((t) => !isBlock(t))

   const renderBlock = (block) =>
      <TimeBlock block={block} members={membersOf(block.id)} taskActionBundle={taskActionBundle} />

   // the floating copy under the cursor while dragging — same row component, so it can't
   // drift from how a task actually looks
   const renderDragOverlay = (id) => {
      const task = [...openTasks, ...nextUpTasks, ...finishedTasks].find((t) => t.id === id)
      if (isBlock(task)) return <div className='rounded-lg border-2 border-accent-muted bg-accent-soft px-3 py-2 font-title'>▦ {task.label}</div>
      return task ? <TaskItem task={task} {...taskActionBundle} showEstimate={true} /> : null
   }
   const clearDay = () => {
      // pull all active tasks into backlog
      moveAllTasksToNextUp()
      deleteAllFinishedTasks()
      setMenu(null)
   }

   const contextItems = {
      clearDay: { label: 'Clear day', onClick: clearDay }
   }

   return (
      <div id='taskList' className='w-full lg:w-1/2 xl:w-[60%] xl:px-10 min-w-150 bg-accent-primary/2 rounded-md'
         onContextMenu={(e) => { e.preventDefault(); setMenu({ x: e.clientX, y: e.clientY }) }}
      >
         {menu && <ContextMenu x={menu.x} y={menu.y}
            items={[contextItems.clearDay]}
            onClose={() => setMenu(null)} />}

         <p className='headerDark'>Tasks</p>
         <div className='relative flex flex-col gap-2 max-w-[95%] xl:max-w-[87%] mx-auto'>
            {/* next to the headline, so it takes no row of its own */}
            <SettingsGear label='Task list settings' open={settingsOpen} onToggle={() => setSettingsOpen(open => !open)}
               className='absolute right-0 -top-10' />
            {settingsOpen && <TasklistSettings />}
            <DayInput onAddTask={handleAddTask} onAddBlock={handleAddBlock} />
            {/* Time display + Bar */}
            <TimeProgress openTasks={openTasks} finishedTasks={finishedTasks} startedAt={startedAt} resetStartedAt={resetStartedAt} />
            <FullDayHint count={heldBackCount} onClose={closeFullDayNote} />
            {/* Running Task Only */}
            {runningTask && (
               <TaskGroup tasks={[runningTask]} {...taskActionBundle} showEstimate={true} />
            )}
            {!runningTaskId && breatherEnd && nextTask && (
               <Breather key={breatherEnd} endsAt={breatherEnd} nextTask={nextTask}
                  onStart={() => taskActions.startTracking(nextTask.id)} />
            )}

            {/* every group on the page shares one DndContext — a drag can only cross
            lists inside the same context, which is what buckets/habits will need */}
            {/* TEST  onMoveAcrossLists={moveTaskAcrossLists} comment out to test visual preference*/}
            <TaskDndArea onReorder={reorderTaskList} onDragFinish={taskActions.finishDrag}
               renderDragOverlay={renderDragOverlay}
               className='flex flex-col gap-6'>
               {/* 💤 Next up (backlog, 'nextUp' bucket) */}
               {/* Todo move to side component when implemented */}
               <TaskSection label='Next up'
                  tasks={nextUpTasks}
                  groupId={`${BACKLOG}:${NEXTUP}`}
                  collapseAction={updateActionTime}
                  taskActions={taskActionBundle}
                  showEstimate={true} />
               {/* ⚡ Active Tasks */}
               <TaskDropZone groupId={ACTIVE} tasks={openTasksWithoutRunning}>
                  <TaskGroup tasks={openTasksWithoutRunning} groupId={ACTIVE} {...taskActionBundle} showEstimate={true} renderBlock={renderBlock}
                     bufferMinutes={bufferMinutes} bufferBeforeFirst={!!runningTask} />
               </TaskDropZone>
               <WaitingHint tasks={waitingTasks} />
               {/* ✅ Finished Tasks */}
               <TaskSection label='Finished tasks'
                  tasks={finishedTasks}
                  groupId={DONE}
                  taskActions={taskActionBundle}
                  showEstimate={true}>
                  <button id='deleteAllFinishedBtn'
                     className={`softButton mt-4 min-w-40 w-1/2 mx-auto block`}
                     disabled={finishedTasks.length === 0}
                     onClick={deleteAllFinishedTasks}>
                     Delete all finished tasks
                  </button>
               </TaskSection>
            </TaskDndArea>
         </div>
      </div>
   )
}
