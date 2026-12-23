import { isBlock } from '../../utils/blocks'
import { DONE } from '../../utils/constants'
import { formatTime, secondsToMinutes } from '../../utils/formatTime'
import { onTheirDay } from '../../utils/trackedByDay'
import TimeFlag from '../elements/TimeFlag'

// time of a task row: open tasks show today and what was left this morning, finished ones their total
export default function TaskTime({ task, isTracking, trackedSeconds }) {
   const isFinished = task.list === DONE
   const [today] = isFinished ? [task] : onTheirDay([task])
   const before = secondsToMinutes((task.trackedTime || 0) - (today.trackedTime || 0))
   return (
      <TimeFlag tracked={(today.trackedTime || 0) + (isTracking ? trackedSeconds : 0)}
         // a finished time block shows its general time only, its duration was never work done
         time={isBlock(task) ? 0 : today.time}
         isTracking={isTracking} isFinished={isFinished}
         tip={before > 0 ? `${formatTime(before)} of ${formatTime(parseInt(task.time) || 0)} done on earlier days` : undefined} />
   )
}
