import { describe, it, expect, afterEach, vi } from 'vitest'
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react'
import OpenSubtaskCheck from './OpenSubtaskCheck'
import SubtaskTracked from './SubtaskTracked'
import useOpenSubtaskCheck from '../../hooks/useOpenSubtaskCheck'
import { ACTIVE, DONE } from '../../utils/constants'

afterEach(() => { cleanup(); localStorage.clear() })

const task = (extra) => ({ id: 1, label: 'A', list: ACTIVE, subtasks: [{ id: 'a', done: true }, { id: 'b', done: false }], ...extra })

describe('useOpenSubtaskCheck', () => {
   const tick = (t) => {
      const toggleDone = vi.fn()
      const { result } = renderHook(() => useOpenSubtaskCheck([t], toggleDone))
      act(() => result.current.toggleDone(1))
      return { toggleDone, check: result.current.check }
   }

   it('finishes and hints by default, asks first with the setting on', () => {
      const hint = tick(task())
      expect(hint.toggleDone).toHaveBeenCalledWith(1)
      expect(hint.check).toEqual({ id: 1, asking: false })
      localStorage.setItem('settings', JSON.stringify({ warnOpenSubtasks: true }))
      const ask = tick(task())
      expect(ask.toggleDone).not.toHaveBeenCalled()
      expect(ask.check).toEqual({ id: 1, asking: true })
   })

   it('stays quiet without open subtasks, when undoing and for habits', () => {
      const quiet = [task({ subtasks: undefined }), task({ list: DONE }), task({ recurring: { active: true, id: 'h' } })]
      for (const t of quiet) {
         const { toggleDone, check } = tick(t)
         expect(toggleDone).toHaveBeenCalled()
         expect(check).toBeNull()
      }
   })
})

describe('OpenSubtaskCheck', () => {
   it('offers done for today in both, finish all only when asking', () => {
      const taskActions = { doneForToday: vi.fn(), finishWithSubtasks: vi.fn() }
      const onClose = vi.fn()
      const { rerender } = render(<OpenSubtaskCheck task={task({ list: DONE })} taskActions={taskActions} onClose={onClose} />)
      expect(screen.getByText(/Finished with 1 subtask open/)).toBeTruthy()
      fireEvent.click(screen.getByText('Done for today'))
      expect(taskActions.doneForToday).toHaveBeenCalledWith(1)
      rerender(<OpenSubtaskCheck asking task={task()} taskActions={taskActions} onClose={onClose} />)
      fireEvent.click(screen.getByText('Finish all'))
      expect(taskActions.finishWithSubtasks).toHaveBeenCalledWith(1)
      expect(onClose).toHaveBeenCalledTimes(2)
   })
})

describe('SubtaskTracked', () => {
   const edit = (value) => {
      const onChange = vi.fn()
      render(<SubtaskTracked label='refs' seconds={27} onChange={onChange} />)
      fireEvent.click(screen.getByLabelText('Edit tracked time for refs'))
      const input = screen.getByLabelText('Tracked time for refs')
      if (value !== undefined) fireEvent.change(input, { target: { value } })
      fireEvent.blur(input)
      cleanup()
      return onChange
   }

   it('arrow keys and scrolling step in full minutes', () => {
      const onChange = vi.fn()
      render(<SubtaskTracked label='refs' seconds={90} onChange={onChange} />)
      fireEvent.click(screen.getByLabelText('Edit tracked time for refs'))
      const input = screen.getByLabelText('Tracked time for refs')
      fireEvent.keyDown(input, { key: 'ArrowUp' })
      expect(input.value).toBe('2:00')
      fireEvent.wheel(input, { deltaY: -100 })
      expect(input.value).toBe('3:00')
      fireEvent.keyDown(input, { key: 'ArrowDown' })
      fireEvent.blur(input)
      expect(onChange).toHaveBeenCalledWith(120)
   })

   it('takes minutes or m:ss, ignores the rest', () => {
      expect(edit('25')).toHaveBeenCalledWith(1500)
      expect(edit('1:30')).toHaveBeenCalledWith(90)
      expect(edit('')).toHaveBeenCalledWith(0)
      expect(edit('abc')).not.toHaveBeenCalled()
      expect(edit()).not.toHaveBeenCalled()
   })
})
