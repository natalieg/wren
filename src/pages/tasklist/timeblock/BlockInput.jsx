import { useRef, useState } from 'react'
import useProjectsContext from '../../../hooks/useProjectsContext'
import DurationInput from '../../../components/elements/DurationInput'
import PlacementButton from '../../../components/elements/PlacementButton'
import ProjectPicker from './ProjectPicker'
import { exactProject } from '../../../utils/projectMatch'

const DEFAULT_MINUTES = 120
// shortest block that makes sense, and one step of the arrow keys / mouse wheel
const HALF_HOUR = 30

// same shape as TaskInput: a picked project binds the block to it, free text makes a topic block
export default function BlockInput({ onSubmit, atTop, onAtTopChange }) {
   const { projects } = useProjectsContext()
   const [topic, setTopic] = useState('')
   const [project, setProject] = useState(null)
   const [minutes, setMinutes] = useState(DEFAULT_MINUTES)
   const [addedCount, setAddedCount] = useState(0)
   const nameRef = useRef(null)

   const submit = () => {
      const target = project ?? exactProject(projects, topic)
      const label = target?.name ?? topic.trim()
      if (!label) return
      onSubmit(target?.id, label, minutes, { atTop })
      setTopic('')
      setProject(null)
      setMinutes(DEFAULT_MINUTES)
      setAddedCount(count => count + 1)
      nameRef.current?.focus()
   }

   const handleProjectChange = (next) => {
      setProject(next)
      // removed again: straight back to typing
      if (!next) nameRef.current?.focus()
   }

   return (
      <div className='flex gap-2 w-full items-center'>
         <ProjectPicker ref={nameRef} text={topic} onTextChange={setTopic}
            project={project} onProjectChange={handleProjectChange} onEnter={submit}>
            <PlacementButton atTop={atTop}
               onChange={(next) => { onAtTopChange(next); nameRef.current?.focus() }} />
         </ProjectPicker>
         {/* new key after adding: back to h */}
         <DurationInput key={addedCount} minutes={minutes} onChange={setMinutes} onEnter={submit}
            defaultUnit='h' min={HALF_HOUR} step={HALF_HOUR} />
      </div>
   )
}
