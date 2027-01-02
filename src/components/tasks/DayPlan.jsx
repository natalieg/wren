import { useContext, useState } from 'react'
import TasksContext from '../../context/TasksContext'
import { ACTIVE, BACKLOG } from '../../utils/constants'
import { dayLoads, fullDayMinutes } from '../../utils/dayLoad'
import { minutesWithoutDay, sessionsOf, suggestPlan } from '../../utils/dayPlan'
import { restsToday } from '../../utils/restDay'
import { formatTime, secondsToMinutes } from '../../utils/formatTime'
import { dayName } from '../../utils/nextUpLimit'
import { addDays, dayKeyToString, logicalDayKey } from '../../utils/rollover'
import { loadSettings } from '../../utils/settings'
import { minutesOpen } from '../../utils/subtasks'
import { secondsBefore, secondsOn } from '../../utils/trackedByDay'

const STEP = 15
const DAYS_AHEAD = 5
const WORKED_SHOWN = 4
const quietButton = 'min-h-8 px-3 rounded-pill border border-accent-muted text-sm font-medium cursor-pointer hover:border-accent-primary'

/** Spreads a long task over days, in the big edit modal. Optional: closed until asked for,
 * or until the task was worked on on an earlier day. */
export default function DayPlan({ task, taskActions, isRunning, trackedSeconds }) {
   const { taskList = [] } = useContext(TasksContext)
   const { rolloverHour, nextUpLimitMode, nextUpLimit } = loadSettings()
   const today = logicalDayKey(new Date(), rolloverHour)

   const sessions = sessionsOf(task, today)
   const planOf = Object.fromEntries(sessions.map(s => [s.day, s.minutes]))
   const workedBefore = secondsBefore(task, dayKeyToString(today))
   const [opened, setOpened] = useState(false)
   const [allDays, setAllDays] = useState(true)
   const isOpen = opened || sessions.length > 0 || workedBefore >= 60

   if (!isOpen) return (
      <button type='button' className={`${quietButton} self-start my-3`} onClick={() => setOpened(true)}>
         + spread over several days
      </button>
   )

   const limit = { mode: nextUpLimitMode, limit: nextUpLimit }
   const days = Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i))
   // a waiting task was taken off today, a suggestion doesn't bring it back
   const suggestable = task.list === ACTIVE ? days : days.slice(1)
   const loads = dayLoads(taskList, task.id, days, limit)
   const workedToday = secondsToMinutes(secondsOn(task, dayKeyToString(today)) + (isRunning ? trackedSeconds : 0))
   const undated = minutesWithoutDay(task, today)

   // sessions further out stay visible
   const planDays = [...new Set([...days, ...sessions.map(s => s.day)])].sort()
      .filter(day => allDays || planOf[day] || (day === today && workedToday))
   const save = (plan) => taskActions.setDayPlan(task.id, plan)
   const change = (day, delta) => {
      const done = day === today ? workedToday : 0
      const minutes = Math.max(planOf[day] ?? 0, done) + delta
      const plan = { ...planOf, [day]: minutes }
      if (minutes <= done) delete plan[day]
      save(plan)
   }

   const worked = Object.entries(task.trackedByDay ?? {})
      .filter(([day, seconds]) => seconds >= 60 && new Date(day) < new Date(dayKeyToString(today)))
      .sort((a, b) => new Date(a[0]) - new Date(b[0]))
   const older = worked.slice(0, -WORKED_SHOWN)
   const olderMinutes = secondsToMinutes(older.reduce((sum, [, s]) => sum + s, 0))
   const recent = worked.slice(-WORKED_SHOWN).map(([day, seconds]) => ({ day: logicalDayKey(new Date(day), 0), minutes: secondsToMinutes(seconds) }))

   const scale = Math.max(90, olderMinutes, workedToday, ...recent.map(r => r.minutes), ...Object.values(planOf))
   const width = (minutes) => `${Math.min(minutes / scale * 100, 100)}%`

   return (
      <section aria-label='Days' className='flex flex-col gap-2.5 py-3 border-t border-border-soft'>
         <div className='flex items-baseline justify-between gap-2'>
            <h3 className='font-bold'>{formatTime(minutesOpen(task))} left</h3>
            <span className='text-xs text-text-secondary'>
               {undated > 0 ? `${formatTime(undated)} without a day` : 'all of it has a day'}
            </span>
         </div>

         {olderMinutes > 0 && <DayRow name='earlier' minutes={olderMinutes} worked={width(olderMinutes)} note='worked' />}
         {recent.map(r => <DayRow key={r.day} name={dayName(r.day, today).slice(0, 3)} minutes={r.minutes} worked={width(r.minutes)} note='worked' />)}
         {planDays.map(day => {
            const done = day === today ? workedToday : 0
            const planned = planOf[day] ?? 0
            const full = loads[day] >= fullDayMinutes(limit)
            const note = !(day in loads) ? '' : loads[day] ? `${formatTime(loads[day])} other tasks${full ? ', full' : ''}` : 'nothing yet'
            return (
               <DayRow key={day} name={day === today ? 'Today' : dayName(day, today)} minutes={Math.max(planned, done)}
                  worked={width(done)} planned={planned > done ? width(planned) : null} note={note} warn={full}
                  onLess={planned > done ? () => change(day, -STEP) : null}
                  // the last part may be shorter than a step
                  onMore={undated > 0 ? () => change(day, Math.min(STEP, undated)) : null} canPlan />
            )
         })}

         <div className='flex flex-wrap gap-2'>
            <button type='button' className={quietButton} data-tip='Puts what is left on your emptiest days'
               onClick={() => { save(suggestPlan(task, suggestable, loads, today)); setAllDays(false) }}>Suggest days</button>
            {!allDays && <button type='button' className={quietButton} onClick={() => setAllDays(true)}>+ pick days</button>}
            {/* everything is planned, the empty days aren't needed anymore */}
            {allDays && sessions.length > 0 && undated === 0 &&
               <button type='button' className={quietButton} onClick={() => setAllDays(false)}>Hide other days</button>}
            {sessions.length > 0 &&
               <button type='button' className='px-2 text-sm font-medium text-text-secondary cursor-pointer hover:underline'
                  onClick={() => { save({}); setAllDays(false) }}>Clear plan</button>}
         </div>
         {/* the "done for today" box at the top says it already */}
         {task.list === BACKLOG && sessions[0]?.day > today && !restsToday(task) &&
            <p className='text-sm text-text-secondary'>Nothing planned today, next session on {dayName(sessions[0].day, today)}</p>}
      </section>
   )
}

// filled = worked, dashed = planned
function DayRow({ name, minutes, worked, planned, note, warn, canPlan, onLess, onMore }) {
   const round = 'size-7 grid place-items-center rounded-full border border-accent-muted text-accent-primary cursor-pointer hover:border-accent-primary disabled:opacity-30 disabled:cursor-default'
   return (
      <div className='grid grid-cols-[3.5rem_minmax(0,1fr)_4rem_4rem] items-center gap-2 text-sm'>
         <span className='font-medium'>{name}</span>
         <div>
            <div className='relative h-4'>
               {planned && <div className='absolute inset-y-0 left-0 rounded-md border border-dashed border-accent-primary bg-surface' style={{ width: planned }} />}
               <div className='absolute inset-y-0 left-0 rounded-md bg-accent-primary/50' style={{ width: worked }} />
            </div>
            <span className={`text-[11px] ${warn ? 'font-bold text-failure' : 'text-text-secondary'}`}>{note}</span>
         </div>
         <span className='text-right text-text-secondary whitespace-nowrap'>{minutes ? formatTime(minutes) : '–'}</span>
         <div className='flex gap-1.5'>
            {canPlan && <>
               <button type='button' aria-label={`Less on ${name}`} className={round} disabled={!onLess} onClick={onLess}>−</button>
               <button type='button' aria-label={`More on ${name}`} className={round} disabled={!onMore} onClick={onMore}>+</button>
            </>}
         </div>
      </div>
   )
}
