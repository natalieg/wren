import { describe, it, expect, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import useTasks from './useTasks'
import HistoryProvider from '../context/HistoryProvider'
import { ACTIVE, BACKLOG, DONE, NEXTUP } from '../utils/constants'

const setup = (tasks) => {
   localStorage.setItem('tasks', JSON.stringify(tasks))
   const { result } = renderHook(() => useTasks(), { wrapper: HistoryProvider })
   return { result, run: (name, ...args) => act(() => { result.current.taskActions[name](...args) }) }
}
const task = (id, extra) => ({ id, label: `T${id}`, time: 60, list: ACTIVE, ...extra })
const subtasks = [{ id: 'a', label: 'a', time: 15, done: true }]

describe('useTasks: subtasks and done for today', () => {
   beforeEach(() => localStorage.clear())

   it('subtask times become the planned time until one is typed by hand', () => {
      const { result, run } = setup([task(1)])
      run('setSubtasks', 1, { subtasks })
      expect(result.current.taskList[0].time).toBe(15)
      run('setSubtaskTimeSync', 1, false)
      expect(result.current.taskList[0].time).toBe(60)
      run('setSubtaskTimeSync', 1, true)
      run('handleFieldChange', 1, 'time', 90)
      run('setSubtasks', 1, { subtasks })
      expect(result.current.taskList[0].time).toBe(90)
   })

   it('done for today waits at the top of Next Up and does not count as postponed', () => {
      const waiting = task(2, { list: BACKLOG, backlog: { bucket: NEXTUP, activationDate: null } })
      const { result, run } = setup([waiting, task(1)])
      run('doneForToday', 1)
      const [first] = result.current.backlogTasks
      expect(first).toMatchObject({ id: 1, backlog: { bucket: NEXTUP } })
      expect(first.backlog.restDay).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(first.postponed).toBeUndefined()
      run('moveTaskToList', 1, ACTIVE)
      expect(result.current.taskList.find(t => t.id === 1).backlog).toBeUndefined()
   })

   it('copying a finished task starts its subtasks fresh', () => {
      const { result, run } = setup([task(1, { list: DONE, subtasks })])
      run('handleCopyTask', 1)
      expect(result.current.taskList.find(t => t.id !== 1).subtasks[0].done).toBe(false)
   })
})
