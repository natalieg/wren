import { useState, useRef, useImperativeHandle, forwardRef } from 'react'
import Input from '../elements/Input'

const TaskInput = forwardRef(function TaskInput({
    id, width, onSubmit, showPlacement = false }, ref) {
    const [taskTime, setTaskTime] = useState(20)
    const [taskName, setTaskName] = useState('')
    // ↑ adds the new task to the top of the list, ↓ to the bottom
    const [atTop, setAtTop] = useState(false)
    const taskNameInputRef = useRef(null)

    const submit = () => {
        onSubmit(taskName, taskTime, { atTop })
        setTaskName('')
        setTaskTime(20)
        taskNameInputRef.current?.focus()
    }

    // lets siblings (e.g. MultiSwitchFlag's Enter handler) trigger a submit
    // without needing to know taskName/taskTime — that state stays private here
    useImperativeHandle(ref, () => ({ submit }))

    const handleKeyDown = (e) => {
        if (e.key !== 'Enter') return
        submit()
    }

    const handleTaskTimeChange = (e) => {
        const value = parseInt(e.target.value)
        if (!isNaN(value)) {
            setTaskTime(value)
        }
    }

    return (
        <div id={`inputArea_${id}`} className='flex gap-2 w-full items-center'>
            <div className={`relative ${width ?? 'w-full'}`}>
                <Input
                    ref={taskNameInputRef}
                    placeholder="Add a new task..."
                    className={showPlacement ? 'pr-11' : ''}
                    value={taskName}
                    onChange={(e) => setTaskName(e.target.value)}
                    onKeyDown={handleKeyDown}
                />
                {showPlacement &&
                    <button type='button'
                        className='absolute right-1.5 top-1/2 -translate-y-1/2 size-7 rounded-sm bg-border-soft text-text-primary hover:bg-accent-muted cursor-pointer select-none'
                        title={atTop ? 'Adding to top' : 'Adding to bottom'}
                        onClick={() => { setAtTop(!atTop); taskNameInputRef.current?.focus() }}>
                        {atTop ? '↑' : '↓'}
                    </button>}
            </div>
            <div className='relative shrink-0'>
                <Input
                    placeholder="Time"
                    type='number'
                    width='w-20'
                    // no spinner: it reserves room and pushes the number away from its unit (arrow keys still step)
                    className='pr-10 text-right font-semibold [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none'
                    value={taskTime}
                    onChange={handleTaskTimeChange}
                    onKeyDown={handleKeyDown}
                />
                <span className='absolute right-3 top-1/2 -translate-y-1/2 text-text-muted text-sm pointer-events-none'>min</span>
            </div>
        </div>
    )
})

export default TaskInput
