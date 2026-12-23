import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import TasksContext from './TasksContext'
import TrackingContext from './TrackingContext'
import useTasks from '../hooks/useTasks'
import { getOpenCopies } from '../hooks/useTaskCopy'
import useBreaksContext from '../hooks/useBreaksContext'
import useProjectsContext from '../hooks/useProjectsContext'
import useTaskKeyboardShortcuts from '../hooks/useTaskKeyboardShortcuts'
import useTabTitle from '../hooks/useTabTitle'
import useLiveEstimates from '../hooks/useLiveEstimates'
import useSettingsContext from '../hooks/useSettingsContext'
import { buildActivityActions } from '../utils/activityTracking'
import { activeBufferMinutes } from '../utils/buffer'
import Modal from '../components/elements/Modal'
import TaskContextMenu from '../components/tasks/TaskContextMenu'
import TaskEditModalBody from '../components/tasks/TaskEditModalBody'
import OpenSubtaskCheck from '../components/tasks/OpenSubtaskCheck'
import useOpenSubtaskCheck from '../hooks/useOpenSubtaskCheck'

function TasksProvider({ children }) {
   const { projects } = useProjectsContext()
   const blocksOnlyProjects = new Set(projects.filter(p => p.blocksOnly).map(p => p.id))
   const { settings } = useSettingsContext()
   const tasks = useTasks({ blocksOnlyProjects, bufferMinutes: activeBufferMinutes(settings),
      nextUpDays: settings.nextUpAheadDays, nextWeekDays: settings.nextWeekAheadDays })
   const breaks = useBreaksContext()
   const { taskList, editingTaskId, runningTaskId, trackedSeconds, setNewActionTime } = tasks
   const { startTracking, stopTracking, startBreak, stopBreak } = buildActivityActions({
      runningTaskId,
      runningBreakId: breaks.runningBreakId,
      taskActions: tasks.taskActions,
      breakActions: breaks,
      setNewActionTime,
   })
   const { toggleDone, check, closeCheck } = useOpenSubtaskCheck(taskList, tasks.taskActions.toggleDone)
   const taskActions = { ...tasks.taskActions, startTracking, stopTracking, toggleDone }
   const TasksContextValue = { ...tasks, taskActions }
   const [modalBig, setModalBig] = useState(false)

   // a running task already drives its own estimates
   useLiveEstimates(settings.liveEstimates && !runningTaskId, setNewActionTime)

   // shared by the hover shortcuts and the right click menu
   const shortcutActions = { ...taskActions, runningTaskId }
   useTaskKeyboardShortcuts(taskList, shortcutActions)

   const runningTask = taskList.find(t => t.id === runningTaskId)
   useTabTitle((runningTask?.trackedTime || 0) + trackedSeconds, runningTask?.label || '',)

   // Modal survives route changes, unlike floating panels
   const location = useLocation()
   useEffect(() => {
      taskActions.setEditingTaskId(null)
      // eslint-disable-next-line react-hooks/exhaustive-deps -- pathname change only
   }, [location.pathname])

   // Find editing task by ID from full taskList
   const editingTask = taskList.find(t => t.id === editingTaskId)
   // true when this task opted out of synching but a sibling in its family is still synching
   const copies = editingTask ? getOpenCopies(editingTask.label, taskList) : []
   const notesOutOfSync = !editingTask?.noteSynch && copies.some(t => t.noteSynch)

   return <TasksContext.Provider value={TasksContextValue}>
      <TrackingContext.Provider value={{ startTracking, stopTracking, startBreak, stopBreak }}>
         {children}
         <TaskContextMenu taskList={taskList} actions={shortcutActions} />
         {editingTask &&
            <Modal title={editingTask.label} width={modalBig ? 'w-[90%] max-w-300' : 'w-188 max-w-[95%]'}
               onMaximize={modalBig ? undefined : () => setModalBig(true)}
               onMinimize={!modalBig ? undefined :() => setModalBig(false)}
               onClose={() => taskActions.setEditingTaskId(null)}>
               <TaskEditModalBody
                  isRunning={editingTask.id === runningTaskId}
                  trackedSeconds={trackedSeconds}
                  task={editingTask}
                  taskActions={taskActions}
                  focusMode={modalBig}
                  hasCopies={copies.length > 0}
                  notesOutOfSync={notesOutOfSync}
                  closeModal={() => taskActions.setEditingTaskId(null)} />
            </Modal>}
         {check &&
            <OpenSubtaskCheck task={taskList.find(t => t.id === check.id)} asking={check.asking}
               taskActions={taskActions} onClose={closeCheck} />}
      </TrackingContext.Provider>
   </TasksContext.Provider>
}

export default TasksProvider
