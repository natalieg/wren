import { useContext } from 'react'
import SettingsContext from '../../context/SettingsContext'
import { DONE } from '../../utils/constants'
import { postponedLevel } from '../../utils/postponed'

const COLORS = {
   yellow: 'bg-gold/60 text-text-primary',
   red: 'bg-red-500 text-white',
}

// on how many days a task was put off, quiet and only from the 2nd day on
export default function PostponedBadge({ task }) {
   const settings = useContext(SettingsContext)?.settings
   if (task.list === DONE || !(task.postponed >= 2)) return null
   return (
      <span className={`ml-2 rounded-full px-1.5 text-xs font-bold ${COLORS[postponedLevel(task, settings)] ?? 'bg-accent-soft/40 text-text-secondary'}`}
         data-tip={`Postponed on ${task.postponed} days`}>
         {task.postponed}×
      </span>
   )
}
