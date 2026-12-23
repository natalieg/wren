import { GlyphBorder } from '../../components/elements/GlyphBorder'
import Header from '../../components/elements/Header'
import { formatTime, formatDatePlusName, secondsToMinutes } from '../../utils/formatTime'
import { breakTimeByType } from '../../utils/breaks'
import { MultiProgressbar } from '../../assets/Progressbar'
import { Divider } from '../../components/elements/Divider'


// only tasks that took more than one day, or aren't finished, need an explanation
const dayNote = ({ workedOn, soFar, planned }) =>
   workedOn ? `worked on · ${formatTime(soFar)}${planned ? ` of ${formatTime(planned)}` : ''}`
      : soFar ? `finished · ${formatTime(soFar)} in total` : ''

// entry: a day from utils/workdays
export default function DayEntry({ entry }) {

   const allTime = entry.tasks.reduce((total, task) => total + task.minutes, 0)


   // TODO workaround with the colors, need to normalize old entries in settings to give them colors to use them here 
   const timeArray = () => {
      let timeEntries = []
      let breakColors = [{ label: 'gaming', color: 'bg-pink-600' }, { label: 'social', color: 'bg-yellow-500' }, { label: 'break', color: 'bg-blue-500' }, { label: 'pause', color: 'bg-indigo-400' }]
      timeEntries.push({ label: 'Tasks', color: 'bg-emerald-500', value: allTime })
      breakTimeByType(entry.breaks).forEach(b => {
         timeEntries.push({
            label: b.name,
            color: breakColors.filter(c => c.label === b.type)[0]?.color || 'bg-gray-500',
            value: secondsToMinutes(b.duration)
         })
      })
      return timeEntries
   }

   const taskStyle = 'flex justify-between w-full max-w-[300px] px-4'
  
   return (
      <GlyphBorder key={entry.date} variant='corners' glyph='⊡'
         color='color-mix(in srgb, var(--color-text-secondary) 30%, transparent)'
         className='min-w-[80%] max-w-[90%]'>
         <div className='flex flex-col items-center p-2'>
            <Header label={formatDatePlusName(entry.date)} fontSize='text-xl' className='pb-2'
               glyphs='․⁘' glyphSize='text-md' />
            <MultiProgressbar objectArray={timeArray()} className='pb-1'
               markHighest={true} />
            <p id={'historyEntrySummary_' + entry.date}
               className={`${taskStyle} pb-2`}>
            </p>
            <Divider label={entry.tasks.filter(t => !t.workedOn).length}/>
            {entry.tasks.map(task => (
               <div key={task.id} className={taskStyle}>
                  <span className={task.workedOn ? 'text-text-secondary' : ''}>
                     {task.label}
                     {dayNote(task) && <span className='block text-xs text-text-muted leading-tight'>{dayNote(task)}</span>}
                  </span>
                  <span className='whitespace-nowrap'>{formatTime(task.minutes)}</span>
               </div>
            ))}
         </div>
      </GlyphBorder>
   )
}
