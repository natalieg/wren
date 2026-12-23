import { useEffect, useState } from 'react'
import { DONE } from '../utils/constants'
import { isRecurring } from '../utils/recurring'
import { loadSettings } from '../utils/settings'
import { openSubtasks } from '../utils/subtasks'

const HINT_MS = 8000

/** Ticking a task with open subtasks: asks first or shows a hint, see the warnOpenSubtasks setting.
 * Returns the toggleDone to use and what OpenSubtaskCheck has to show: { id, asking } or null. */
export default function useOpenSubtaskCheck(taskList, toggleDone) {
   const [check, setCheck] = useState(null)

   useEffect(() => {
      if (!check || check.asking) return
      const timer = setTimeout(() => setCheck(null), HINT_MS)
      return () => clearTimeout(timer)
   }, [check])

   const checkedToggle = (id) => {
      const task = taskList.find(t => t.id === id)
      const finishing = task && task.list !== DONE && openSubtasks(task).length > 0
      const asking = loadSettings().warnOpenSubtasks
      if (finishing && asking) return setCheck({ id, asking })
      toggleDone(id)
      // a habit comes back by its rhythm, "done for today" would mean nothing
      setCheck(finishing && !isRecurring(task) ? { id, asking } : null)
   }
   return { toggleDone: checkedToggle, check, closeCheck: () => setCheck(null) }
}
