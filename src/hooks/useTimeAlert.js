import { useEffect, useRef } from 'react'
import { minutesToSeconds } from '../utils/formatTime'
import { playTimerSound } from '../utils/playSound'
import { isBlock } from '../utils/blocks'
import { onTheirDay } from '../utils/dayPlan'

/** Rings once when the running task gets over its planned time, not when it already was at the start. */
export default function useTimeAlert(taskList, runningId, trackedSeconds) {
   // the current run: { id, time, dayPlan, silent }
   const runRef = useRef(null)
   useEffect(() => {
      const task = taskList.find(t => t.id === runningId)
      // a block's general time has no estimate to run over
      if (!task || isBlock(task)) { runRef.current = null; return }
      // rings when today's part is done, not only at the end of the whole task
      const [today] = onTheirDay([task])
      const { trackedTime, time } = today.time > 0 ? today : task
      const isOver = time > 0 && (trackedTime || 0) + trackedSeconds > minutesToSeconds(time)

      const run = runRef.current
      // a new start, or a changed plan: may ring again, unless it's over already
      if (run?.id !== task.id || run.time !== task.time || run.dayPlan !== task.dayPlan) {
         runRef.current = { id: task.id, time: task.time, dayPlan: task.dayPlan, silent: isOver }
         return
      }
      if (!isOver || run.silent) return
      run.silent = true
      playTimerSound()
   }, [taskList, runningId, trackedSeconds])
}
