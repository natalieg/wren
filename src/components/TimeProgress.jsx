import Bar from './elements/Bar'
import { formatTime, formatClockTime } from '../utils/formatTime'
import { minutesLeft, minutesDone } from '../utils/blocks'

export default function TimeProgress({ openTasks, finishedTasks, startedAt, resetStartedAt }) {
  // blocks count once, not on top of their tasks — see utils/blocks
  const totalTimeLeft = minutesLeft(openTasks, finishedTasks);

  // if tracked < 1min it falls back to the estimate — see effectiveMinutes in utils/formatTime
  // LATER evaluate if user can change this behaviour in settings
  const totalTimeDone = minutesDone(finishedTasks);

  const totalTimePlanned = totalTimeDone + totalTimeLeft;
  const donePercent = totalTimePlanned > 0 ? (totalTimeDone / totalTimePlanned) * 100 : 0;

  return (
    <div id='timePanel' className='todayCard select-none flex flex-col gap-3'>
      <div className='grid grid-cols-3 items-baseline text-sm font-semibold text-text-secondary'>
        <span className='uppercase tracking-wide'>Today</span>
        <span className='group text-center'>Started: {formatClockTime(startedAt)}
          <span className='opacity-0 group-hover:opacity-100 cursor-pointer softTransition'
            onClick={resetStartedAt} title='Reset start time'> ↩ </span>
        </span>
        <span className='text-right' title={`${formatTime(totalTimeLeft)} left`}>
          <span className='text-success'>{formatTime(totalTimeDone)}</span>/{formatTime(totalTimePlanned)}
        </span>
      </div>
      <Bar percent={donePercent} color='success' />
    </div>
  )
}
