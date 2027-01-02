import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import useTasks from './useTasks'
import HistoryProvider from '../context/HistoryProvider'
import { ACTIVE, BACKLOG, DONE, NEXTUP, NEXTWEEK } from '../utils/constants'

// The rollover runs once on mount, when the stored startedAt belongs to an earlier
// logical day — so seeding that plus the task list is the whole harness.
const seedSettings = (overrides = {}) =>
   localStorage.setItem('settings', JSON.stringify({
      rolloverHour: 4,
      defaultStartTime: '09:00',
      rolloverActive: true,
      autoDeleteFinished: false,
      ...overrides,
   }))

const seedYesterday = () =>
   localStorage.setItem('startedAt', new Date('2026-08-10T10:00:00').toISOString())

const seedTasks = (tasks) => localStorage.setItem('tasks', JSON.stringify(tasks))

const finishedHabit = (overrides = {}) => ({
   id: 1,
   label: 'Yoga',
   time: 15,
   list: DONE,
   finishedTimestamp: '2026-08-10T18:00:00.000Z',
   trackedTime: 2700, // 45 minutes done yesterday
   startedAt: '2026-08-10T17:15:00.000Z',
   previousList: ACTIVE,
   recurring: { active: true, id: 'habit-1', count: 3 },
   ...overrides,
})

const rollOver = () => {
   vi.setSystemTime(new Date('2026-08-11T09:30:00'))
   seedYesterday()
   return renderHook(() => useTasks(), { wrapper: HistoryProvider })
}

const openTaskFor = (result, habitId) =>
   result.current.taskList.find(t => t.list !== DONE && t.recurring?.id === habitId)

describe('recurring tasks on rollover', () => {
   beforeEach(() => {
      localStorage.clear()
      vi.useFakeTimers()
      seedSettings()
   })

   afterEach(() => {
      vi.useRealTimers()
   })

   it('adds a fresh task and leaves the finished one exactly as it was', () => {
      seedTasks([finishedHabit()])
      const { result } = rollOver()

      expect(result.current.taskList).toHaveLength(2)
      expect(result.current.finishedTasks).toHaveLength(1)
      expect(result.current.finishedTasks[0]).toMatchObject({ id: 1, trackedTime: 2700 })
   })

   it('copies what the habit defines and nothing about yesterday', () => {
      seedTasks([finishedHabit()])
      const copy = openTaskFor(rollOver().result, 'habit-1')

      expect(copy).toMatchObject({ label: 'Yoga', time: 15, list: ACTIVE })
      expect(copy.recurring).toEqual({ active: true, id: 'habit-1', count: 3 })
      expect(copy.trackedTime).toBeUndefined()
      expect(copy.finishedTimestamp).toBeUndefined()
      expect(copy.startedAt).toBeUndefined()
      expect(copy.previousList).toBeUndefined()
   })

   // the id is what keeps yesterday's history entry unreachable from today's task
   it('gives the copy its own task id', () => {
      seedTasks([finishedHabit()])
      const copy = openTaskFor(rollOver().result, 'habit-1')

      expect(copy.id).not.toBe(1)
      expect(typeof copy.id).toBe('string')
   })

   it('leaves a finished task that is not recurring alone', () => {
      seedTasks([{ ...finishedHabit(), recurring: undefined }])
      const { result } = rollOver()

      expect(result.current.taskList).toHaveLength(1)
      expect(result.current.taskList[0].list).toBe(DONE)
   })

   it('leaves a recurring task that was switched off alone', () => {
      seedTasks([finishedHabit({ recurring: { active: false, id: 'habit-1', count: 3 } })])
      const { result } = rollOver()

      expect(result.current.taskList).toHaveLength(1)
   })

   // without this guard a finished task that never gets auto-deleted would spawn a
   // copy every single day
   it('makes no copy when the habit already has an unfinished task', () => {
      seedTasks([
         finishedHabit(),
         { id: 2, label: 'Yoga', time: 15, list: ACTIVE, recurring: { active: true, id: 'habit-1', count: 3 } },
      ])
      const { result } = rollOver()

      expect(result.current.taskList).toHaveLength(2)
   })

   it('makes one copy when the same habit was finished on several days', () => {
      seedTasks([finishedHabit(), finishedHabit({ id: 2 })])
      const { result } = rollOver()

      expect(result.current.taskList).toHaveLength(3)
      expect(result.current.taskList.filter(t => t.list === ACTIVE)).toHaveLength(1)
   })

   // finished Mon 2026-08-10, rollover lands on Tue 2026-08-11
   it('lets a habit that is not due yet wait in the backlog until its day', () => {
      seedTasks([finishedHabit({ recurring: { active: true, id: 'habit-1', rhythm: { type: 'everyN', n: 3 } } })])
      const copy = openTaskFor(rollOver().result, 'habit-1')

      expect(copy).toMatchObject({ list: BACKLOG, backlog: { bucket: NEXTWEEK, activationDate: '2026-08-13' } })
   })

   it('copies a weekday habit straight to the day list when today is one of its days', () => {
      seedTasks([finishedHabit({ recurring: { active: true, id: 'habit-1', rhythm: { type: 'weekdays', days: [2] } } })])
      expect(openTaskFor(rollOver().result, 'habit-1')).toMatchObject({ list: ACTIVE })
   })

   it('counts from the latest finished day when several exist', () => {
      seedTasks([
         finishedHabit({ id: 1, finishedTimestamp: '2026-08-10T18:00:00.000Z', recurring: { active: true, id: 'habit-1', rhythm: { type: 'everyN', n: 2 } } }),
         finishedHabit({ id: 2, finishedTimestamp: '2026-08-08T18:00:00.000Z', recurring: { active: true, id: 'habit-1', rhythm: { type: 'everyN', n: 2 } } }),
      ])
      expect(openTaskFor(rollOver().result, 'habit-1').backlog.activationDate).toBe('2026-08-12')
   })

   it('makes no second copy while one is already waiting in the backlog', () => {
      seedTasks([
         finishedHabit(),
         { id: 2, label: 'Yoga', time: 15, list: BACKLOG, backlog: { bucket: NEXTWEEK, activationDate: '2026-08-13' }, recurring: { active: true, id: 'habit-1' } },
      ])
      expect(rollOver().result.current.taskList).toHaveLength(2)
   })

   it('moves backlog tasks to the day list once their activation day has come', () => {
      seedTasks([
         { id: 1, label: 'Due', time: 15, list: BACKLOG, backlog: { bucket: NEXTWEEK, activationDate: '2026-08-11' } },
         { id: 2, label: 'Later', time: 15, list: BACKLOG, backlog: { bucket: NEXTWEEK, activationDate: '2026-08-12' } },
      ])
      const { taskList } = rollOver().result.current

      expect(taskList.find(t => t.id === 1)).toMatchObject({ list: ACTIVE, backlog: undefined })
      expect(taskList.find(t => t.id === 2)).toMatchObject({ list: BACKLOG })
   })

   // the settings "simulate rollover" button: startedAt 25h back, task finished today
   it('a spread task stays on days with a session and waits on the others', () => {
      const base = { label: 'Poster', time: 120, list: ACTIVE }
      seedTasks([
         { ...base, id: 1, dayPlan: { '2026-08-10': 30, '2026-08-13': 30 } },
         { ...base, id: 2, dayPlan: { '2026-08-11': 30, '2026-08-13': 30 } },
         { ...base, id: 3, dayPlan: { '2026-08-10': 30 } },
         { ...base, id: 4, list: BACKLOG, backlog: { bucket: NEXTUP, activationDate: '2026-08-11' }, dayPlan: { '2026-08-11': 30 } },
      ])
      const { result } = rollOver()
      const open = result.current.taskList.filter(t => t.list === ACTIVE).map(t => t.id)
      expect(open).toEqual([2, 3, 4])
      const waiting = result.current.backlogTasks[0]
      expect(waiting).toMatchObject({ id: 1, backlog: { activationDate: '2026-08-13' } })
      expect(waiting.postponed).toBeUndefined()
   })

   it('simulated rollover: a habit finished today waits for tomorrow', () => {
      vi.setSystemTime(new Date('2026-08-11T20:00:00'))
      localStorage.setItem('startedAt', new Date('2026-08-10T19:00:00').toISOString())
      seedTasks([finishedHabit({ finishedTimestamp: '2026-08-11T17:00:00.000Z', notes: '✅ a' })])
      const { result } = renderHook(() => useTasks(), { wrapper: HistoryProvider })

      expect(openTaskFor(result, 'habit-1')).toMatchObject({
         list: BACKLOG, notes: '🟦 a', backlog: { bucket: NEXTWEEK, activationDate: '2026-08-12' },
      })
   })

   it('copies before the finished tasks are deleted', () => {
      seedSettings({ autoDeleteFinished: true })
      seedTasks([finishedHabit()])
      const { result } = rollOver()

      expect(result.current.finishedTasks).toHaveLength(0)
      expect(openTaskFor(result, 'habit-1')).toMatchObject({ label: 'Yoga', list: ACTIVE })
   })
})

describe('Next Up limit on rollover', () => {
   const nextUp = (id, time = 30, extra = {}) =>
      ({ id, label: `T${id}`, time, list: BACKLOG, backlog: { bucket: NEXTUP, activationDate: null }, ...extra })
   const listOf = (result, id) => result.current.taskList.find(t => t.id === id).list

   beforeEach(() => {
      localStorage.clear()
      vi.useFakeTimers()
   })

   afterEach(() => {
      vi.useRealTimers()
   })

   it('moves all of Next Up without a limit, like before', () => {
      seedSettings()
      seedTasks([nextUp(1), nextUp(2), nextUp(3)])
      const { result } = rollOver()
      expect([1, 2, 3].map(id => listOf(result, id))).toEqual([ACTIVE, ACTIVE, ACTIVE])
   })

   it('moves only the first tasks up to a task limit', () => {
      seedSettings({ nextUpLimitMode: 'tasks', nextUpLimit: 2 })
      seedTasks([nextUp(1), nextUp(2), nextUp(3)])
      const { result } = rollOver()
      expect([1, 2, 3].map(id => listOf(result, id))).toEqual([ACTIVE, ACTIVE, BACKLOG])
   })

   it('counts unfinished tasks, so the day only fills up to the limit', () => {
      seedSettings({ nextUpLimitMode: 'tasks', nextUpLimit: 3 })
      const open = (id) => ({ id, label: `T${id}`, time: 30, list: ACTIVE })
      seedTasks([open(8), open(9), nextUp(1), nextUp(2)])
      const { result } = rollOver()
      expect([8, 9, 1, 2].map(id => listOf(result, id))).toEqual([ACTIVE, ACTIVE, ACTIVE, BACKLOG])
   })

   it('leaves blocks-only projects out: they take no slot and wait for a block', () => {
      seedSettings({ nextUpLimitMode: 'tasks', nextUpLimit: 1 })
      seedTasks([{ id: 9, label: 'T9', time: 30, list: ACTIVE, project: 'p1' }, nextUp(1, 30, { project: 'p1' }), nextUp(2)])
      vi.setSystemTime(new Date('2026-08-11T09:30:00'))
      seedYesterday()
      const { result } = renderHook(() => useTasks({ blocksOnlyProjects: new Set(['p1']) }), { wrapper: HistoryProvider })
      expect([9, 1, 2].map(id => listOf(result, id))).toEqual([ACTIVE, BACKLOG, ACTIVE])
   })

   it('brings nothing new while old tasks fill the limit, fixed dates still come', () => {
      seedSettings({ nextUpLimitMode: 'tasks', nextUpLimit: 1 })
      seedTasks([
         { id: 9, label: 'T9', time: 30, list: ACTIVE }, nextUp(1),
         nextUp(2, 30, { backlog: { bucket: NEXTUP, activationDate: '2026-08-11' } }),
      ])
      const { result } = rollOver()
      expect([9, 1, 2].map(id => listOf(result, id))).toEqual([ACTIVE, BACKLOG, ACTIVE])
   })

   it('notes when old tasks filled the limit, until it is closed', () => {
      seedSettings({ nextUpLimitMode: 'tasks', nextUpLimit: 2 })
      const open = (id) => ({ id, label: `T${id}`, time: 30, list: ACTIVE })
      seedTasks([open(8), open(9), nextUp(1)])
      const { result } = rollOver()
      expect(result.current.heldBackCount).toBe(2)
      const reloaded = () => renderHook(() => useTasks(), { wrapper: HistoryProvider }).result.current.heldBackCount
      expect(reloaded()).toBe(2)
      act(() => result.current.closeFullDayNote())
      expect(result.current.heldBackCount).toBe(0)
      expect(reloaded()).toBe(0)
   })

   it('has no note when something new came or nothing was waiting', () => {
      const open = { id: 9, label: 'T9', time: 30, list: ACTIVE }
      const noteFor = (tasks, limit) => {
         localStorage.clear()
         seedSettings({ nextUpLimitMode: 'tasks', nextUpLimit: limit })
         seedTasks(tasks)
         return rollOver().result.current.heldBackCount
      }
      expect(noteFor([open, nextUp(1)], 2)).toBe(0)
      expect(noteFor([open], 1)).toBe(0)
      expect(noteFor([open, nextUp(1)], 0)).toBe(0)
      expect(noteFor([open, nextUp(1)], 1)).toBe(1)
   })

   it('fills an hour limit and always brings parked habits', () => {
      seedSettings({ nextUpLimitMode: 'hours', nextUpLimit: 1 })
      seedTasks([nextUp(1, 45), nextUp(2, 30), nextUp(3, 15, { recurring: { active: true, id: 'h' } })])
      const { result } = rollOver()
      expect([1, 2, 3].map(id => listOf(result, id))).toEqual([ACTIVE, BACKLOG, ACTIVE])
   })

   it('counts habits left open as postponed only when switched on', () => {
      const habit = { id: 1, label: 'Yoga', time: 15, list: ACTIVE, recurring: { active: true, id: 'h' } }
      const parked = nextUp(2, 15, { postponed: 1, recurring: { active: true, id: 'h2' } })
      const postponed = (countUnfinishedHabits) => {
         localStorage.clear()
         seedSettings({ countUnfinishedHabits })
         seedTasks([habit, parked])
         const { result } = rollOver()
         return [1, 2].map(id => result.current.taskList.find(t => t.id === id).postponed)
      }
      expect(postponed(false)).toEqual([undefined, 1])
      expect(postponed(true)).toEqual([1, 1])
   })

   it('lets a skipped habit wait for its date', () => {
      seedSettings({ nextUpLimitMode: 'tasks', nextUpLimit: 2 })
      const habit = { recurring: { active: true, id: 'h' } }
      seedTasks([
         nextUp(1, 15, { ...habit, backlog: { bucket: NEXTUP, activationDate: '2026-08-12' } }),
         nextUp(2, 15, { recurring: { active: true, id: 'h2' }, backlog: { bucket: NEXTUP, activationDate: '2026-08-11' } }),
      ])
      const { result } = rollOver()
      expect([1, 2].map(id => listOf(result, id))).toEqual([BACKLOG, ACTIVE])
   })
})
