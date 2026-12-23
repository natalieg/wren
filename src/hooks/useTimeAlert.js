import { useEffect, useRef } from 'react'
import { minutesToSeconds } from '../utils/formatTime'
import { playTimerSound } from '../utils/playSound'
import { isBlock } from '../utils/blocks'
import { onTheirDay } from '../utils/dayPlan'

export default function useTimeAlert(taskList, runningId, trackedSeconds) {
   const alertedRef = useRef(null)
   useEffect(() => {
      const task = taskList.find(t => t.id === runningId)
      // a block's general time has no estimate to run over
      if (!task || isBlock(task)) { alertedRef.current = null; return }
      // rings when today's part is done, not only at the end of the whole task
      const [today] = onTheirDay([task])
      const { trackedTime, time } = today.time > 0 ? today : task
      const isOver = (trackedTime || 0) + trackedSeconds > minutesToSeconds(time)
      if (isOver && alertedRef.current !== runningId) {
         // playTimerSound reads settings fresh each time 
         playTimerSound()
         alertedRef.current = runningId
      }
      if (!isOver) alertedRef.current = null
   }, [taskList, runningId, trackedSeconds])
}
