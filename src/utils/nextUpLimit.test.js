import { describe, it, expect } from 'vitest'
import { planNextUp, splitNextUp, dayLabel, LIMIT_HOURS, LIMIT_TASKS } from './nextUpLimit'
import { ACTIVE, BACKLOG, NEXTUP, NEXTWEEK } from './constants'

const DAY = '2026-12-23'
const task = (id, time = 30, extra = {}) =>
   ({ id, label: `T${id}`, time, list: BACKLOG, backlog: { bucket: NEXTUP, activationDate: null }, ...extra })
const dated = (id, date, time = 30, bucket = NEXTWEEK) =>
   task(id, time, { backlog: { bucket, activationDate: date } })

describe('planNextUp', () => {
   it('takes everything on the first day without a limit', () => {
      const { dayOf } = planNextUp([task(1), task(2), task(3)], { limit: 0 }, DAY)
      expect([...dayOf.values()]).toEqual([DAY, DAY, DAY])
   })

   it('spreads tasks over the days in list order with a task limit', () => {
      const { dayOf } = planNextUp([task(1), task(2), task(3)], { mode: LIMIT_TASKS, limit: 2 }, DAY)
      expect(dayOf.get(1)).toBe(DAY)
      expect(dayOf.get(2)).toBe(DAY)
      expect(dayOf.get(3)).toBe('2026-12-24')
   })

   it('fills an hour limit without skipping a task that does not fit', () => {
      const tasks = [task(1, 60), task(2, 90), task(3, 15)]
      const { dayOf } = planNextUp(tasks, { mode: LIMIT_HOURS, limit: 2 }, DAY)
      expect(dayOf.get(1)).toBe(DAY)
      expect(dayOf.get(2)).toBe('2026-12-24') // 15m would still fit on day one, order wins
      expect(dayOf.get(3)).toBe('2026-12-24')
   })

   it('lets a task bigger than the whole hour limit through on an empty day', () => {
      const { dayOf } = planNextUp([task(1, 300), task(2, 30)], { mode: LIMIT_HOURS, limit: 2 }, DAY)
      expect(dayOf.get(1)).toBe(DAY)
      expect(dayOf.get(2)).toBe('2026-12-24')
   })

   it('gives dated tasks their slot first, from any bucket', () => {
      const tasks = [task(1), task(2), dated(3, DAY)]
      const { dayOf } = planNextUp(tasks, { mode: LIMIT_TASKS, limit: 2 }, DAY)
      expect(dayOf.get(3)).toBe(DAY)
      expect(dayOf.get(1)).toBe(DAY)
      expect(dayOf.get(2)).toBe('2026-12-24')
   })

   it('reports when dated tasks alone are over the limit', () => {
      const tasks = [dated(1, DAY), dated(2, DAY), task(3)]
      const { dayOf, over } = planNextUp(tasks, { mode: LIMIT_TASKS, limit: 1 }, DAY)
      expect(over).toBe(true)
      expect(dayOf.get(3)).toBe('2026-12-24')
   })

   it('leaves habits and non-backlog tasks out', () => {
      const habit = task(1, 30, { recurring: { active: true, id: 'h' } })
      const active = task(2, 30, { list: ACTIVE, backlog: undefined })
      const { dayOf } = planNextUp([habit, active, task(3)], { mode: LIMIT_TASKS, limit: 1 }, DAY)
      expect(dayOf.has(1)).toBe(false)
      expect(dayOf.has(2)).toBe(false)
      expect(dayOf.get(3)).toBe(DAY)
   })
})

describe('splitNextUp', () => {
   it('splits coming and waiting, habits always come', () => {
      const habit = task(9, 30, { recurring: { active: true, id: 'h' } })
      const { coming, waiting, lastDay } = splitNextUp([task(1), task(2), habit, task(3)], { mode: LIMIT_TASKS, limit: 1 }, DAY)
      expect(coming.map(t => t.id)).toEqual([1, 9])
      expect(waiting.map(t => t.id)).toEqual([2, 3])
      expect(lastDay).toBe('2026-12-25')
   })
})

describe('dayLabel', () => {
   it('names tomorrow, weekdays within a week, dates further out', () => {
      expect(dayLabel('2026-12-23', '2026-12-22')).toBe('tomorrow')
      expect(dayLabel('2026-12-25', '2026-12-22')).toBe('Fri')
      expect(dayLabel('2027-01-03', '2026-12-22')).toBe('03.01.')
   })
})
