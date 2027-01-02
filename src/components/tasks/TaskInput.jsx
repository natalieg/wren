import { useState, useRef, useImperativeHandle, forwardRef } from 'react'
import DurationInput from '../elements/DurationInput'
import Input from '../elements/Input'
import PlacementButton from '../elements/PlacementButton'

// atTop belongs to the parent, the arrow only shows when onAtTopChange is passed
const TaskInput = forwardRef(function TaskInput({
    id, width, placeholder = 'Add a new task...', autoFocus, onSubmit, atTop = false, onAtTopChange }, ref) {
    const [taskTime, setTaskTime] = useState(20)
    const [taskName, setTaskName] = useState('')
    const [addedCount, setAddedCount] = useState(0)
    const taskNameInputRef = useRef(null)

    const submit = () => {
        onSubmit(taskName, taskTime, { atTop })
        setTaskName('')
        setTaskTime(20)
        setAddedCount(count => count + 1)
        taskNameInputRef.current?.focus()
    }

    // lets siblings (e.g. MultiSwitchFlag's Enter handler) trigger a submit
    // without needing to know taskName/taskTime — that state stays private here
    useImperativeHandle(ref, () => ({ submit }))

    const handleKeyDown = (e) => {
        if (e.key !== 'Enter') return
        submit()
    }

    return (
        <div id={`inputArea_${id}`} className='flex gap-2 w-full items-center'>
            <div className={`relative ${width ?? 'w-full'}`}>
                <Input
                    ref={taskNameInputRef}
                    placeholder={placeholder}
                    autoFocus={autoFocus}
                    className={onAtTopChange ? 'pr-11' : ''}
                    value={taskName}
                    onChange={(e) => setTaskName(e.target.value)}
                    onKeyDown={handleKeyDown}
                />
                {onAtTopChange &&
                    <PlacementButton atTop={atTop}
                        onChange={(next) => { onAtTopChange(next); taskNameInputRef.current?.focus() }} />}
            </div>
            {/* new key after adding: back to min, or the next "20" would be 20 hours */}
            <DurationInput key={addedCount} minutes={taskTime} onChange={setTaskTime} onEnter={submit} />
        </div>
    )
})

export default TaskInput
