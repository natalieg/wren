import { useEffect, useState } from 'react'
import taskShortcuts from '../../config/taskShortcuts'
import { PAUSED, RETIRED } from '../../utils/constants'
import { isRecurring } from '../../utils/recurring'
import { canResetPostponed } from '../../utils/postponed'
import { matchesTaskId } from '../../utils/taskId'
import ContextMenu from '../elements/ContextMenu'
import DeleteHabitModal from './DeleteHabitModal'

// everything the shortcuts can do with this task right now
function buildItems(task, actions, askDeleteHabit) {
   const possible = taskShortcuts.filter(s =>
      s.context === 'tasks' && s.condition(task, actions) && !s.hideInMenu?.(task, actions))
   const items = possible.map((s, i) => ({
      label: typeof s.label === 'function' ? s.label(task) : s.label,
      shortcut: s.key,
      divider: i > 0 && s.group !== possible[i - 1].group,
      danger: s.group === 'delete',
      onClick: () => s.action(task, actions),
   }))
   return isRecurring(task) ? [...items, ...habitItems(task, actions, askDeleteHabit)] : items
}

// no shortcuts for these, deleting the whole habit asks first
function habitItems(task, actions, askDeleteHabit) {
   const habitId = task.recurring.id
   const first = {
      [PAUSED]: { label: 'Resume habit', onClick: () => actions.resumeHabit(habitId) },
      [RETIRED]: { label: 'Bring back', onClick: () => actions.resumeHabit(habitId) },
   }[task.list] ?? { label: 'Pause habit', onClick: () => actions.pauseHabit(habitId) }
   return [
      { ...first, divider: task.list !== RETIRED }, // nothing above it there
      ...(canResetPostponed(task) ? [{ label: 'Reset postponed counter', onClick: () => actions.resetHabitPostponed(habitId) }] : []),
      ...(task.list === RETIRED ? [] : [{ label: 'Retire habit', onClick: () => actions.retireHabit(habitId) }]),
      { label: 'Delete habit', divider: true, danger: true, onClick: () => askDeleteHabit(task.id) },
   ]
}

/** Right click menu for every task row in the app, mounted once in TasksProvider. */
export default function TaskContextMenu({ taskList, actions }) {
   const [menu, setMenu] = useState(null)
   const [deletingId, setDeletingId] = useState(null)

   // capture on window: runs before the day list's own menu and keeps that one closed
   useEffect(() => {
      const handleContextMenu = (e) => {
         const row = e.target.closest?.('[data-task-context="tasks"]')
         if (!row) return
         e.preventDefault()
         e.stopPropagation()
         setMenu({ x: e.clientX, y: e.clientY, taskId: row.dataset.taskId })
      }
      window.addEventListener('contextmenu', handleContextMenu, true)
      return () => window.removeEventListener('contextmenu', handleContextMenu, true)
   }, [])

   const task = menu && taskList.find(t => matchesTaskId(t, menu.taskId))
   const deleting = deletingId && taskList.find(t => t.id === deletingId)

   return <>
      {task &&
         <ContextMenu x={menu.x} y={menu.y} items={buildItems(task, actions, setDeletingId)} onClose={() => setMenu(null)} />}
      {deleting &&
         <DeleteHabitModal task={deleting} deleteHabit={actions.deleteHabit} retireHabit={actions.retireHabit} moveTaskToList={actions.moveTaskToList}
            onClose={() => setDeletingId(null)} />}
   </>
}
