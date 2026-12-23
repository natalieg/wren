import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import useTasks from './useTasks'
import HistoryProvider from '../context/HistoryProvider'
import { ACTIVE, BACKLOG, DONE, NEXTUP } from '../utils/constants'
import { addDays, logicalDayKey } from '../utils/rollover'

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
      run('changeSubtasks', 1, { update: () => subtasks })
      expect(result.current.taskList[0].time).toBe(15)
      run('setSubtaskTimeSync', 1, false)
      expect(result.current.taskList[0].time).toBe(60)
      run('setSubtaskTimeSync', 1, true)
      run('handleFieldChange', 1, 'time', 90)
      run('changeSubtasks', 1, { update: () => subtasks })
      expect(result.current.taskList[0].time).toBe(90)
   })

   it('one timer: a running subtask counts for itself and for the task', () => {
      vi.useFakeTimers()
      const { result, run } = setup([task(1, { subtasks: [{ id: 'a', label: 'a' }, { id: 'b', label: 'b' }] })])
      const wait = (seconds) => act(() => { vi.advanceTimersByTime(seconds * 1000) })
      const current = () => result.current.taskList[0]
      run('startTracking', 1, 'a')
      wait(60)
      run('startTracking', 1, 'b')
      wait(30)
      // general time on purpose, while b gets ticked: its time isn't lost
      act(() => {
         result.current.taskActions.startTracking(1, null)
         result.current.taskActions.changeSubtasks(1, { update: list => list.map(s => s.id === 'b' ? { ...s, done: true } : s) })
      })
      wait(10)
      run('stopTracking')
      expect(current().trackedTime).toBe(100)
      expect(current().subtasks).toMatchObject([{ trackedTime: 60 }, { trackedTime: 30, done: true }])
      vi.useRealTimers()
   })

   it('finishing a running task takes its last seconds into the history', () => {
      vi.useFakeTimers()
      const { run } = setup([task(1)])
      run('startTracking', 1)
      act(() => { vi.advanceTimersByTime(120 * 1000) })
      run('toggleDone', 1)
      const [entry] = JSON.parse(localStorage.getItem('history'))[0].tasks
      expect(entry.trackedTime).toBe(120)
      expect(Object.values(entry.trackedByDay)).toEqual([120])
      vi.useRealTimers()
   })

   it('play on the task picks an open subtask, unless the setting says otherwise', () => {
      const { result, run } = setup([task(1, { subtasks: [...subtasks, { id: 'b', label: 'b' }] })])
      run('startTracking', 1)
      expect(result.current.taskList[0].runningSubtaskId).toBe('b')
      run('stopTracking')
      localStorage.setItem('settings', JSON.stringify({ playStartsSubtask: false }))
      run('startTracking', 1)
      expect(result.current.taskList[0].runningSubtaskId).toBeNull()
   })

   it('new tasks and copies remember when they were added', () => {
      const { result, run } = setup([task(1)])
      expect(result.current.taskList[0].knownSince).toBeTruthy()
      run('handleCopyTask', 1)
      run('handleAddTask', 'new', 5)
      const added = result.current.taskList.filter(t => t.id !== 1)
      expect(added).toHaveLength(2)
      expect(added.every(t => t.createdAt && !t.knownSince)).toBe(true)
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

   it('a spread task waits for its next session, without counting as postponed', () => {
      const tomorrow = addDays(logicalDayKey(new Date(), 4), 1)
      const today = addDays(tomorrow, -1)
      const { result, run } = setup([task(1), task(2)])
      // half of it has no day yet, so it stays on today
      run('setDayPlan', 1, { [tomorrow]: 30 })
      expect(result.current.backlogTasks).toEqual([])
      run('setDayPlan', 1, { [tomorrow]: 60 })
      expect(result.current.backlogTasks[0].backlog.restDay).toBeUndefined()
      run('setDayPlan', 1, { [today]: 30, [tomorrow]: 30 })
      expect(result.current.backlogTasks).toEqual([])
      run('setDayPlan', 1, { [tomorrow]: 60 })
      expect(result.current.backlogTasks[0]).toMatchObject({ id: 1, backlog: { activationDate: tomorrow } })
      expect(result.current.backlogTasks[0].postponed).toBeUndefined()
      run('moveTaskToList', 1, ACTIVE)
      run('doneForToday', 1)
      expect(result.current.backlogTasks[0].backlog.activationDate).toBe(tomorrow)
      run('handleCopyTask', 1)
      expect(result.current.taskList.find(t => t.id !== 1 && t.id !== 2).dayPlan).toBeUndefined()
   })

   it('finishing can tick the open subtasks, or turn into done for today afterwards', () => {
      const open = [{ id: 'a', label: 'a', done: false }]
      const history = () => JSON.parse(localStorage.getItem('history')).flatMap(d => d.tasks)
      const { result, run } = setup([task(1, { subtasks: open }), task(2, { subtasks: open }), task(3, { list: BACKLOG, backlog: { bucket: NEXTUP } })])
      run('finishWithSubtasks', 1)
      expect(result.current.finishedTasks[0].subtasks[0].done).toBe(true)
      expect(history()[0].subtasks[0].done).toBe(true)
      run('toggleDone', 2)
      run('doneForToday', 2)
      expect(history().map(t => t.id)).toEqual([1])
      expect(result.current.backlogTasks.map(t => t.id)).toEqual([2, 3])
      expect(result.current.backlogTasks[0].subtasks[0].done).toBe(false)
   })

   it('changing later days leaves a task done for today where it is', () => {
      const tomorrow = addDays(logicalDayKey(new Date(), 4), 1)
      const today = addDays(tomorrow, -1)
      const { result, run } = setup([task(1, { dayPlan: { [today]: 30, [tomorrow]: 30 } })])
      run('doneForToday', 1)
      run('setDayPlan', 1, { [today]: 30, [tomorrow]: 15 })
      expect(result.current.backlogTasks.map(t => t.id)).toEqual([1])
   })

   it('copying a finished task starts its subtasks fresh', () => {
      const { result, run } = setup([task(1, { list: DONE, subtasks })])
      run('handleCopyTask', 1)
      expect(result.current.taskList.find(t => t.id !== 1).subtasks[0].done).toBe(false)
   })
})
