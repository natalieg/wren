import { forwardRef, useId, useState } from 'react'
import useProjectsContext from '../../../hooks/useProjectsContext'
import Input from '../../../components/elements/Input'
import ProjectFlag from '../../../components/elements/ProjectFlag'
import { exactProject, matchProjects } from '../../../utils/projectMatch'

// Either a picked project (shown as a flag) or free text, which is a topic.
// Enter first takes the highlighted option, the next Enter calls onEnter. children: buttons inside the field
const ProjectPicker = forwardRef(function ProjectPicker({ text, onTextChange, project, onProjectChange, onEnter, children }, ref) {
   const { projects, addProject } = useProjectsContext()
   const listId = useId()
   const [open, setOpen] = useState(false)
   // -1: nothing highlighted, so Enter in an empty field picks nothing
   const [highlight, setHighlight] = useState(-1)

   const topic = text.trim()
   const options = matchProjects(projects, text).map(p => ({ key: p.id, project: p }))
   // creating comes last, so Enter never makes a project by accident
   if (topic && !exactProject(projects, text)) options.push({ key: 'topic' }, { key: 'create' })
   const showList = open && !project && options.length > 0

   const pickProject = (picked) => {
      onProjectChange(picked)
      onTextChange('')
   }

   const pick = (option) => {
      if (option.project) pickProject(option.project)
      if (option.key === 'create') pickProject({ id: addProject(topic), name: topic })
      setOpen(false)
   }

   const handleChange = (e) => {
      onTextChange(e.target.value)
      setOpen(true)
      setHighlight(e.target.value.trim() ? 0 : -1)
   }

   const handleOpen = () => {
      setOpen(true)
      setHighlight(topic ? 0 : -1)
   }

   // leaving the field with a project's full name typed out still means that project
   const handleBlur = () => {
      setOpen(false)
      const exact = !project && exactProject(projects, text)
      if (exact) pickProject(exact)
   }

   const handleKeyDown = (e) => {
      if (e.key === 'Enter') {
         return showList && options[highlight] ? pick(options[highlight]) : onEnter()
      }
      if (project) {
         if (e.key === 'Backspace') onProjectChange(null)
         return
      }
      if (e.key === 'Escape') return setOpen(false)
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      e.preventDefault()
      if (!showList) return handleOpen()
      const next = highlight + (e.key === 'ArrowDown' ? 1 : -1)
      setHighlight(Math.min(Math.max(next, 0), options.length - 1))
   }

   return (
      <div className='relative w-full'>
         <Input ref={ref} className='pr-24' placeholder={project ? '' : 'Project or topic...'}
            value={text} readOnly={!!project}
            onChange={handleChange} onClick={handleOpen} onKeyDown={handleKeyDown} onBlur={handleBlur}
            role='combobox' aria-label='Project or topic' aria-expanded={showList} aria-controls={listId} autoComplete='off' />
         {project &&
            <ProjectFlag name={project.name} onRemove={() => onProjectChange(null)}
               className='absolute left-2 top-1/2 -translate-y-1/2 max-w-[calc(100%-4rem)]' />}
         {topic && !showList &&
            <span className='absolute right-11 top-1/2 -translate-y-1/2 text-xs text-text-muted pointer-events-none'>topic</span>}
         {children}
         {showList &&
            <ul id={listId} role='listbox'
               className='absolute z-20 inset-x-0 top-full mt-1 p-1 max-h-72 overflow-y-auto rounded-md border border-accent-muted bg-surface shadow-lg'>
               {options.map((option, i) =>
                  <li key={option.key} role='option' aria-selected={i === highlight}
                     // keeps the highlighted one visible when the list scrolls
                     ref={i === highlight ? (li) => li?.scrollIntoView?.({ block: 'nearest' }) : undefined}
                     className={`flex items-center px-2 py-1.5 rounded-sm cursor-pointer ${i === highlight ? 'bg-accent-soft/40' : ''}`}
                     onMouseEnter={() => setHighlight(i)}
                     // keeps the focus in the field, otherwise its blur closes the list before the click lands
                     onMouseDown={(e) => e.preventDefault()}
                     onClick={() => pick(option)}>
                     {option.project && <ProjectFlag name={option.project.name} />}
                     {option.key === 'topic' &&
                        <span className='truncate'>“{topic}” <span className='text-xs text-text-muted'>as a free topic, no project</span></span>}
                     {option.key === 'create' &&
                        <span className='truncate text-text-secondary'>✦ create project “{topic}”</span>}
                  </li>)}
            </ul>}
      </div>
   )
})

export default ProjectPicker
