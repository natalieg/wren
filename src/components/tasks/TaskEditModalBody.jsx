import Textarea from '../elements/Textarea'
import Checkbox from '../elements/Checkbox'
import SwitchTag from '../elements/SwitchTag'
import MultiSwitchFlag from '../elements/MultiSwitchFlag'
import { bucketOptions } from '../../utils/buckets'
import { isRecurring, isResting, carriesNotes } from '../../utils/recurring'
import { pinStartToday } from '../../utils/pins'
import { logicalDayKey } from '../../utils/rollover'
import { loadSettings } from '../../utils/settings'
import { DONE, ACTIVE, BACKLOG } from '../../utils/constants'
import PlayBtn from '../elements/PlayBtn'
import { secondsToMinutes, minutesToSeconds, formatTimeWithSeconds, formatClockTime, timeValueToToday } from '../../utils/formatTime'
import Bar from '../elements/Bar'
import LabeledField from '../elements/LabeledField'
import CheckboxCount from '../CheckboxCount'
import CheckboxWithLabel from '../elements/CheckboxWithLabel'
import SimpleTag from '../elements/SimpleTag'
import TaskEditSettings from './TaskEditSettings'
import TaskEditActions from './TaskEditActions'

//todo refine 'focus mode' styling
export default function TaskEditModalBody({ task, closeModal, isRunning, trackedSeconds, taskActions, className, focusMode, notesOutOfSync }) {
   const { id, label, notes, noteSynch, time, trackedTime = 0 } = task
   const { handleFieldChange, toggleDone, toggleActive, toggleNoteSynch, toggleHabitNotes, startTracking, stopTracking } = taskActions
   const done = task.list === DONE
   const isBacklog = task.list === BACKLOG
   const isActive = task.list === ACTIVE
   const thisTrackedTime = trackedTime + (isRunning ? trackedSeconds : 0)
   const minutesTrackedTime = secondsToMinutes(thisTrackedTime)
   const isTrackedMoreThanPlanned = minutesTrackedTime > time

   const handleKeyDown = (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
         e.preventDefault()  //prevents \n in label
         closeModal()
      }
   }

   const handleTrackedTimeChange = (e) => {
      // parse first, then convert — the other way round relied on '5' * 60 coercing
      const minutes = parseInt(e.target.value) || 0
      handleFieldChange(id, 'trackedTime', minutesToSeconds(minutes))
   }

   // TODO check if this method should be put in taskActions, since it is a field change
   const handleToggleRecurring = () => {
      // a pin set before turning recurring on becomes the habit's daily time
      const fixedTime = task.recurring?.fixedTime ?? (task.fixedStart ? formatClockTime(task.fixedStart) : undefined)
      const newRecurring = task.recurring?.active
         ? { ...task.recurring, active: false }
         // the old settings come back: rhythm, count, pauses
         : { ...task.recurring, active: true, interval: 1, unit: 'day', id: task.recurring?.id || crypto.randomUUID(), fixedTime,
            startDate: task.recurring?.startDate ?? logicalDayKey(new Date(), loadSettings().rolloverHour) }
      handleFieldChange(id, 'recurring', newRecurring)
   }

   // '' unpins. Shows the pin only while it counts, same rule as the scheduler
   // eslint-disable-next-line react-hooks/purity -- display-only, never written to state
   const pinStart = pinStartToday(task, Date.now())
   const pinValue = pinStart !== null ? formatClockTime(pinStart) : ''
   const setPin = (value) => {
      handleFieldChange(id, 'fixedStart', value ? timeValueToToday(value) : undefined)
      if (isRecurring(task)) handleFieldChange(id, 'recurring', { ...task.recurring, fixedTime: value || undefined })
   }

   return (

      <div id={`taskEditModalBody_${id}`} className={`flex gap-2 pr-2 mt-2
      overflow-y-auto max-h-[90vh]  scrollbar-thin scrollbar-thumb-purple-400/60
      ${className || ''} ${focusMode ? 'h-[70vh]' : ''}`}>
         <div className={`flex flex-col w-[95%] max-w-240  mx-auto 
            ${focusMode ? 'gap-4 pt-4' : ' gap-2'}`}>
            <div className='flex flex-col pl-8 gap-1 '>
               {/* Active/Inactive Tag + bucket, only relevant once parked */}
               {/* wraps instead of overflowing when a backlog bucket makes the tag row wide */}
               <div className='pl-0 -mt-1 flex flex-wrap gap-2 items-center justify-between'>
                  <div className='flex gap-2 items-center'>
                     {/* Recurring TODO move to a different place in the modal 
                     - rework modal layout when more settings are here */}
                     <SwitchTag label1='↻' label2='●'
                        onClick={handleToggleRecurring}
                        active={task.recurring?.active}
                        title="Toggle Recurring" />
                     {/* active/inactive */}
                     {isResting(task)
                        ? <SimpleTag value={task.list} />
                        : <SwitchTag label1='active' label2='inactive'
                           onClick={() => toggleActive(id)}
                           active={isActive}
                           title="Active/Inactive" />}
                     {isActive &&
                        <PlayBtn id={'toggleTracking_' + id}
                           backgroundColor={'bg-gradient-mutewarm'}
                           active={isRunning}
                           showAlways={true}
                           onClick={() => isRunning ? stopTracking() : startTracking(id)} />}
                     {/* bucket [next up, next week, someday...] */}
                     {isBacklog &&
                        <MultiSwitchFlag options={bucketOptions} value={task.backlog?.bucket} width='w-28'
                           onChange={(bucket) => handleFieldChange(id, BACKLOG, { ...task.backlog, bucket })} />}
                  </div>
                  <div id={`timeBox_${id}`} className='flex space-x-1 shrink-0'>
                     {/* Fixed start — pins the task to a time, ✕ or a cleared input unpins */}
                     <div className='relative'>
                        <LabeledField
                           id={`fixedStart_${id}`}
                           label="📌 Starts"
                           type="time"
                           width='w-24'
                           value={pinValue}
                           onChange={(e) => setPin(e.target.value)}
                           onKeyDown={handleKeyDown}
                        />
                        {pinValue &&
                           <button type='button' title='Unpin'
                              className='absolute top-0 right-0 text-xs text-text-muted hover:text-text-primary'
                              onClick={() => setPin('')}>✕</button>}
                     </div>
                     {/* Tracked Time — read-only while the timer runs, so a typed
                         value can't collide with the next failsafe flush */}
                     <LabeledField
                        id={`trackedTime_${id}`}
                        label="Tracked"
                        placeholder="0"
                        type="number"
                        width='w-16'
                        viewOnly={isRunning}
                        onClick={isRunning ? stopTracking : undefined}
                        value={isRunning ? formatTimeWithSeconds(thisTrackedTime) : minutesTrackedTime}
                        onChange={handleTrackedTimeChange}
                        onKeyDown={handleKeyDown}
                     />
                     {/* Planned Time */}
                     <LabeledField
                        id={`plannedTime_${id}`}
                        label="Planned"
                        placeholder="Time"
                        type="number"
                        width='w-14'
                        value={time}
                        onChange={(e) => handleFieldChange(id, 'time', parseInt(e.target.value) || 0)}
                        onKeyDown={handleKeyDown}
                        backgroundColor={isRunning ? (isTrackedMoreThanPlanned ? 'bg-failure-light' : 'bg-success-light') : ''}
                     />
                  </div>
               </div>

               {/* Progress Bar, tracked Time  */}
               {(thisTrackedTime > 0 || isRunning) &&
                  <div className='my-2'>
                     <Bar percent={thisTrackedTime / minutesToSeconds(time) * 100} overflowEffect={true}
                        height={focusMode ? 'h-6' : 'h-2'} />
                  </div>
               }
            </div>

            <div className='flex gap-2 items-start'>
               <div className='pt-2'>
                  <Checkbox id={id} onToggle={() => toggleDone(id)} checked={done} />
               </div>
               <div className='flex flex-col gap-2 w-full'>
                  <Textarea
                     placeholder="Task description"
                     value={label}
                     onChange={(e) => handleFieldChange(id, 'label', e.target.value)}
                     onKeyDown={handleKeyDown}
                  />
               </div>
            </div>

            <TaskEditSettings task={task} taskActions={taskActions} />

            <div>
               <label className='text-[14px] ml-2 -mb-2'>Notes</label>
               <div className='flex gap-2 items-center justify-between mb-0'>
                  {notes && notes?.length > 0 && <CheckboxCount text={notes} />}
                  <div className='flex items-center gap-2'>
                     {notesOutOfSync &&
                        <span className='text-[12px] text-gold' title="Other copies of this task are still synching notes — this one isn't">
                           ⚠ out of sync
                        </span>}
                     {/* habits: carries notes into the next day, a habit-wide switch */}
                     {isRecurring(task)
                        ? <CheckboxWithLabel onChange={() => toggleHabitNotes(task.recurring.id)} checked={carriesNotes(task.recurring)} label="Sync Notes" />
                        : <CheckboxWithLabel onChange={() => toggleNoteSynch(id)} checked={noteSynch} label="Sync Notes" />}
                  </div>
               </div>
               <Textarea
                  placeholder="Add SubTasks with []"
                  value={notes}
                  onChange={(e) => handleFieldChange(id, 'notes', e.target.value)}
                  onKeyDown={handleKeyDown}
               />
            </div>

            <TaskEditActions task={task} taskActions={taskActions} closeModal={closeModal} />
         </div>
      </div>
   )
}
