import { useState } from 'react'
import { ACTIVE, DONE } from '../../utils/constants'
import { formatTime, formatTimeWithSeconds, minutesToSeconds, secondsToMinutes } from '../../utils/formatTime'
import { isResting } from '../../utils/recurring'
import { canRestToday, restsToday } from '../../utils/restDay'
import { nextSession, sessionsOf } from '../../utils/dayPlan'
import { dayName } from '../../utils/nextUpLimit'
import { logicalDayKey } from '../../utils/rollover'
import { loadSettings } from '../../utils/settings'
import { timeSections } from '../../utils/subtasks'
import LabeledField from '../elements/LabeledField'
import SubtaskBar from './SubtaskBar'

// start button, progress and "done for today"
export default function TaskEditTimer({ task, taskActions, isRunning, trackedSeconds, onKeyDown, showPlan }) {
   const [editing, setEditing] = useState(false)
   const { id, time, trackedTime = 0 } = task
   const { handleFieldChange, startTracking, stopTracking, doneForToday, moveTaskToList } = taskActions

   const seconds = trackedTime + (isRunning ? trackedSeconds : 0)
   // ticked subtasks move the bar too, tracked or not
   const sections = timeSections(task, isRunning ? trackedSeconds : 0)
   const doneSeconds = seconds + sections.reduce((sum, s) => sum + (s.estimated ? s.seconds : 0), 0)
   const doneText = isRunning && doneSeconds === seconds ? formatTimeWithSeconds(seconds) : formatTime(secondsToMinutes(doneSeconds))

   const canTrack = task.list !== DONE && !isResting(task)
   const rests = restsToday(task)
   const today = logicalDayKey(new Date(), loadSettings().rolloverHour)
   const sessions = sessionsOf(task, today)
   const session = rests && nextSession(task, today)
   const runningSubtask = isRunning && task.subtasks?.find(s => s.id === task.runningSubtaskId)

   return (
      <div className='flex flex-col gap-2 pb-1'>
         {canTrack &&
            <button type='button' onClick={() => isRunning ? stopTracking() : startTracking(id)}
               className={`min-h-10 rounded-pill font-bold text-white cursor-pointer hover:shadow-glow-accent
                  ${isRunning ? 'bg-text-secondary' : 'bg-accent-primary'}`}>
               {isRunning ? 'Pause' : rests ? 'Keep going' : 'Start'}
            </button>}
         <SubtaskBar sections={sections} minutes={time} />
         <button type='button' aria-expanded={editing} title='Edit times' onClick={() => setEditing(!editing)}
            className='self-start text-xs text-text-secondary cursor-pointer hover:text-accent-primary'>
            {doneText} of {formatTime(time || 0)}
         </button>
         {/* the big mode has the day plan itself */}
         {showPlan && sessions.length > 0 && !rests &&
            <span className='text-xs text-text-secondary'>
               Planned: {sessions.map(s => `${s.day === today ? 'Today' : dayName(s.day, today)} ${formatTime(s.minutes)}`).join(' · ')}
            </span>}
         {runningSubtask && <span className='truncate text-xs text-text-secondary'>on: {runningSubtask.label}</span>}
         {editing &&
            <div className='flex gap-2'>
               <LabeledField id={`plannedTime_${id}`} label='Planned' placeholder='min' type='number' value={time}
                  onChange={(e) => handleFieldChange(id, 'time', parseInt(e.target.value) || 0)} onKeyDown={onKeyDown} />
               {/* read-only while the timer runs, so a typed value can't collide with the next failsafe flush */}
               <LabeledField id={`trackedTime_${id}`} label='Tracked' placeholder='0' type='number' viewOnly={isRunning}
                  value={isRunning ? formatTimeWithSeconds(seconds) : secondsToMinutes(seconds)}
                  onChange={(e) => handleFieldChange(id, 'trackedTime', minutesToSeconds(parseInt(e.target.value) || 0))}
                  onKeyDown={onKeyDown} />
            </div>}
         {canRestToday(task, isRunning) &&
            <button type='button' onClick={() => doneForToday(id)}
               className='min-h-8 rounded-pill border border-accent-muted bg-surface text-sm font-bold cursor-pointer hover:border-accent-primary'>
               Done for today
            </button>}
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
