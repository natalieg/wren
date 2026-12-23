import { useState } from 'react'
import useProjectsContext from '../../hooks/useProjectsContext'
import { exactProject } from '../../utils/projectMatch'
import Input from '../elements/Input'
import { chipClass } from '../elements/chipStyles'

// the task's project as a badge, a click offers the others or a new one
export default function ProjectBadge({ projectId, onChange, isOpen, onToggle }) {
   const { projects, addProject } = useProjectsContext()
   const [draft, setDraft] = useState(null)
   const project = projects.find(p => p.id === projectId)

   const pick = (id) => {
      onChange(id)
      setDraft(null)
      onToggle()
   }
   const create = (e) => {
      const name = draft.trim()
      if (e.key !== 'Enter' || !name) return
      pick(exactProject(projects, name)?.id ?? addProject(name))
   }

   return (
      <div className='py-1'>
         <button type='button' aria-label={`Project: ${project?.name ?? 'none'}`} aria-expanded={isOpen} onClick={onToggle}
            className={`max-w-full truncate rounded-pill border px-3 py-0.5 text-sm font-medium cursor-pointer
               ${project ? 'border-gold bg-gold/15' : 'border-dashed border-text-muted text-text-secondary'}`}>
            {project?.name ?? 'no project'}
         </button>
         {isOpen &&
            <div className='flex flex-wrap gap-1.5 pt-2 pb-3'>
               {projects.map(p => (
                  <button key={p.id} type='button' aria-pressed={p.id === projectId} className={chipClass(p.id === projectId)}
                     onClick={() => pick(p.id === projectId ? undefined : p.id)}>{p.name}</button>
               ))}
               {draft === null
                  ? <button type='button' className={`${chipClass(false)} border-dashed`} onClick={() => setDraft('')}>+ create new project</button>
                  : <Input slim autoFocus aria-label='Project name' placeholder='Name, then Enter' value={draft}
                     onChange={(e) => setDraft(e.target.value)} onKeyDown={create} />}
            </div>}
      </div>
   )
}
