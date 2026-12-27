import { ACTIVE, DONE } from '../../utils/constants'
import { formatTime, formatTimeWithSeconds, minutesToSeconds, secondsToMinutes } from '../../utils/formatTime'
import { isResting } from '../../utils/recurring'
import { canRestToday, restsToday } from '../../utils/restDay'
import { nextSession, sessionsOf } from '../../utils/dayPlan'
import { dayName } from '../../utils/nextUpLimit'
import { logicalDayKey } from '../../utils/rollover'
import { loadSettings } from '../../utils/settings'
import { tickedSeconds, timeSections } from '../../utils/subtasks'
import LabeledField from '../elements/LabeledField'
import SubtaskBar from './SubtaskBar'

// start button, progress and "done for today"
export default function TaskEditTimer({ task, taskActions, isRunning, trackedSeconds, onKeyDown, showPlan }) {
   const { id, time, trackedTime = 0 } = task
   const { handleFieldChange, startTracking, stopTracking, doneForToday, moveTaskToList } = taskActions

   const seconds = trackedTime + (isRunning ? trackedSeconds : 0)
   // ticked subtasks move the bar too, tracked or not
   const sections = timeSections(task, isRunning ? trackedSeconds : 0)
   const tickedMinutes = secondsToMinutes(tickedSeconds(task, isRunning ? trackedSeconds : 0))

   const canTrack = task.list !== DONE && !isResting(task)
   const rests = restsToday(task)
   const today = logicalDayKey(new Date(), loadSettings().rolloverHour)
   const sessions = sessionsOf(task, today)
   const session = rests && nextSession(task, today)
   const runningSubtask = isRunning && task.subtasks?.find(s => s.id === task.runningSubtaskId)

   return (
      <div className='flex flex-col gap-2 pb-1'>
         {canTrack &&
            <div className='flex gap-2'>
               <button type='button' onClick={() => isRunning ? stopTracking() : startTracking(id)}
                  className={`min-h-10 grow rounded-pill font-bold text-white cursor-pointer hover:shadow-glow-accent
                     ${isRunning ? 'bg-text-secondary' : 'bg-accent-primary'}`}>
                  {isRunning ? 'Pause' : rests ? 'Keep going' : 'Start'}
               </button>
               {canRestToday(task, isRunning) &&
                  <button type='button' aria-label='Done for today' data-tip='Done for today' onClick={() => doneForToday(id)}
                     className='grid size-10 shrink-0 place-items-center rounded-full border border-accent-muted bg-surface text-accent-primary cursor-pointer hover:border-accent-primary'>
                     <svg width='16' height='16' viewBox='0 0 16 16' fill='currentColor' aria-hidden='true'>
                        <path d='M13.5 9.8A6 6 0 1 1 6.200 2.500a5 5 0 0 0 7.300 7.300z' />
                     </svg>
                  </button>}
            </div>}
         <SubtaskBar sections={sections} minutes={time} />
         <div className='flex items-end gap-1.5 text-text-secondary'>
            {/* read-only while the timer runs, so a typed value can't collide with the next failsafe flush */}
            <LabeledField id={`trackedTime_${id}`} label='Tracked' placeholder='0' type='number' width='w-18' viewOnly={isRunning}
               value={isRunning ? formatTimeWithSeconds(seconds) : secondsToMinutes(seconds) || ''}
               onChange={(e) => handleFieldChange(id, 'trackedTime', minutesToSeconds(parseInt(e.target.value) || 0))}
               onKeyDown={onKeyDown} />
            <span className='pb-1'>/</span>
            <LabeledField id={`plannedTime_${id}`} label='Planned' placeholder='0' type='number' width='w-18' value={time || ''}
               onChange={(e) => handleFieldChange(id, 'time', parseInt(e.target.value) || 0)} onKeyDown={onKeyDown} />
            <span className='pb-1.5 text-xs'>min</span>
         </div>
         {/* moves the bar, but isn't tracked time */}
         {tickedMinutes > 0 && <span className='text-xs text-text-secondary'>+ {formatTime(tickedMinutes)} ticked off</span>}
         {/* the big mode has the day plan itself */}
         {showPlan && sessions.length > 0 && !rests &&
            <span className='text-xs text-text-secondary'>
               Planned: {sessions.map(s => `${s.day === today ? 'Today' : dayName(s.day, today)} ${formatTime(s.minutes)}`).join(' · ')}
            </span>}
         {runningSubtask && <span className='truncate text-xs text-text-secondary'>on: {runningSubtask.label}</span>}
         {rests &&
            <div className='rounded-md border border-gold/50 bg-gold/15 px-3 py-2 text-sm'>
               <strong>Done for today ✦</strong>
               <p>{session ? `Back on ${dayName(session.day, today)} for ${formatTime(session.minutes)}`
                  : 'Waits at the top of Next Up'}</p>
               <button type='button' className='text-xs font-bold text-accent-primary cursor-pointer'
                  onClick={() => moveTaskToList(id, ACTIVE)}>Undo</button>
            </div>}
      </div>
   )
}
