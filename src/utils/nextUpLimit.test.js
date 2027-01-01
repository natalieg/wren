import { describe, it, expect } from 'vitest'
import { planNextUp, splitNextUp, withActivationDate, reorderNextUp, dayLabel, dayName, estimatedDay, SHOW_DATE, LIMIT_HOURS, LIMIT_TASKS } from './nextUpLimit'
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

   it('lets a habit wait when it has a later date', () => {
      const skipped = task(9, 30, { recurring: { active: true, id: 'h' }, backlog: { bucket: NEXTUP, activationDate: '2026-12-24' } })
      const { coming, waiting } = splitNextUp([task(1), skipped], { mode: LIMIT_TASKS, limit: 1 }, DAY)
      expect(coming.map(t => t.id)).toEqual([1])
      expect(waiting.map(t => t.id)).toEqual([9])
   })

   it('shows dated tasks from other buckets in the box when they come', () => {
      const { coming } = splitNextUp([task(1), dated(2, DAY), dated(3, '2026-12-28')], { mode: LIMIT_TASKS, limit: 2 }, DAY)
      expect(coming.map(t => t.id)).toEqual([1, 2])
   })

   it('sorts waiting as a timeline, fixed dates first within their day', () => {
      const tasks = [task(1), task(2), task(3), dated(4, '2026-12-24', 30, NEXTUP)]
      const { waiting } = splitNextUp(tasks, { mode: LIMIT_TASKS, limit: 1 }, DAY)
      // day 1: T1 · day 2: T4 (fixed) + nothing else fits · day 3: T2 · day 4: T3
      expect(waiting.map(t => t.id)).toEqual([4, 2, 3])
   })
})

describe('leftover tasks', () => {
   const open = (id, time = 30, extra = {}) => ({ id, label: `T${id}`, time, list: ACTIVE, ...extra })
   const limit = { mode: LIMIT_TASKS, limit: 3 }
   const ids = (list) => list.map(t => t.id)

   it('take slots on the first day only when they count', () => {
      const tasks = [open(8), open(9), task(1), task(2), task(3)]
      const { dayOf } = planNextUp(tasks, limit, DAY, { countLeftover: true })
      expect([1, 2, 3].map(id => dayOf.get(id))).toEqual([DAY, '2026-12-24', '2026-12-24'])
   })

   it('take their open time from an hour limit', () => {
      const tasks = [open(9, 90), task(1, 30), task(2, 30)]
      const { dayOf } = planNextUp(tasks, { mode: LIMIT_HOURS, limit: 2 }, DAY, { countLeftover: true })
      expect([1, 2].map(id => dayOf.get(id))).toEqual([DAY, '2026-12-24'])
   })

   it('leave out habits, blocks and spread tasks that wait for a later day', () => {
      const tasks = [
         open(7, 30, { recurring: { active: true, id: 'h' } }), open(8, 60, { kind: 'block' }),
         open(9, 60, { dayPlan: { '2026-12-28': 60 } }), task(1), task(2), task(3),
      ]
      const { ifDone } = splitNextUp(tasks, limit, DAY)
      expect(ifDone).toEqual([])
   })

   it('split the box in sure ones and those that come once today is done', () => {
      const tasks = [open(8), open(9), task(1), task(2), task(3), task(4)]
      const { coming, ifDone, openToday, openMinutes, waiting } = splitNextUp(tasks, limit, DAY)
      expect(openMinutes).toBe(60)
      expect(ids(coming)).toEqual([1, 2, 3])
      expect(ids(ifDone)).toEqual([2, 3])
      expect(openToday).toBe(2)
      expect(ids(waiting)).toEqual([4])
   })

   it('never hold back a fixed date', () => {
      const tasks = [open(7), open(8), open(9), task(1), dated(2, DAY)]
      const { ifDone, over } = splitNextUp(tasks, limit, DAY)
      expect(ids(ifDone)).toEqual([1])
      expect(over).toBe(false)
   })
})

describe('reorderNextUp', () => {
   const ids = (list) => list.map(t => t.id)
   // shown: 1, D(dated), 2, 3 — stored with D last
   const tasks = [task(1), task(2), task(3), dated(9, '2026-12-24', 30, NEXTUP)]
   const shown = [1, 9, 2, 3]

   it('moves an undated task among the undated ones', () => {
      expect(ids(reorderNextUp(tasks, shown, 3, 1))).toEqual([3, 1, 2, 9])
   })

   it('lands right after a dated row, from above', () => {
      expect(ids(reorderNextUp(tasks, shown, 1, 9))).toEqual([1, 2, 3, 9])
   })

   it('lands right after a dated row, from below', () => {
      expect(ids(reorderNextUp(tasks, shown, 3, 9))).toEqual([1, 3, 2, 9])
   })

   it('puts a drop on the bare list at the end', () => {
      expect(ids(reorderNextUp(tasks, shown, 1, 'backlog:nextUp'))).toEqual([2, 3, 1, 9])
   })

   it('lands in front of the row with before, also when moving down', () => {
      expect(ids(reorderNextUp(tasks, shown, 1, 3, { before: true }))).toEqual([2, 1, 3, 9])
   })

   it('lets dated tasks swap too with anyDate, only within the given rows', () => {
      // box: D and 2; 1 and 3 wait and keep their slots
      expect(ids(reorderNextUp(tasks, [2, 9], 9, 2, { anyDate: true }))).toEqual([1, 9, 3, 2])
   })

   it('leaves dated tasks and other lists alone', () => {
      expect(reorderNextUp(tasks, shown, 9, 1)).toBe(tasks)
   })
})

describe('withActivationDate', () => {
   it('sets and clears the date of a backlog task only', () => {
      const tasks = [task(1), task(2, 30, { list: ACTIVE, backlog: undefined })]
      const dated = withActivationDate(tasks, 1, '2026-12-28')
      expect(dated[0].backlog).toEqual({ bucket: NEXTUP, activationDate: '2026-12-28' })
      expect(withActivationDate(dated, 1, '')[0].backlog.activationDate).toBeNull()
      expect(withActivationDate(tasks, 2, '2026-12-28')[1]).toBe(tasks[1])
   })

   it('picking a day resets the postponed count of a habit, skipping or clearing does not', () => {
      const habit = task(1, 30, { postponed: 3, recurring: { active: true, id: 'h', postponedTotal: 5 } })
      const [planned] = withActivationDate([habit], 1, '2026-12-28')
      expect(planned.postponed).toBeUndefined()
      expect(planned.recurring.postponedTotal).toBe(5)
      expect(withActivationDate([habit], 1, '2026-12-28', { skip: true })[0].postponed).toBe(3)
      expect(withActivationDate([habit], 1, null)[0].postponed).toBe(3)
   })

   it('a normal task keeps its postponed count when it gets a day', () => {
      expect(withActivationDate([task(1, 30, { postponed: 3 })], 1, '2026-12-28')[0].postponed).toBe(3)
   })
})

describe('estimatedDay', () => {
   const undated = (id, backlog) => ({ id, time: 10, list: BACKLOG, backlog })
   const limit = { mode: LIMIT_TASKS, limit: 1 }

   it('is the forecast in Next Up and the soft date in Next Week', () => {
      const list = [undated(1, { bucket: NEXTUP }), undated(2, { bucket: NEXTUP }), undated(3, { bucket: NEXTWEEK, softDate: '2026-12-29' })]
      expect(list.map(t => estimatedDay(t, list, limit, DAY))).toEqual(['2026-12-23', '2026-12-24', '2026-12-29'])
   })

   it('stays empty for fixed dates, Someday, habits and the day list', () => {
      const list = [
         undated(1, { bucket: NEXTUP, activationDate: '2026-12-30' }),
         undated(2, { bucket: 'someday' }),
         { ...undated(3, { bucket: NEXTUP }), recurring: { active: true, id: 'h' } },
         { id: 4, time: 10, list: ACTIVE },
      ]
      expect(list.map(t => estimatedDay(t, list, limit, DAY))).toEqual([null, null, null, null])
   })
})

describe('dayLabel', () => {
   it('names tomorrow, weekdays within a week, dates further out', () => {
      expect(dayLabel('2026-12-23', '2026-12-22')).toBe('tomorrow')
      expect(dayLabel('2026-12-25', '2026-12-22')).toBe('Fri')
      expect(dayLabel('2027-01-03', '2026-12-22')).toBe('Sun, 03.01.')
   })

   it('full adds the date to near days too, for everything from Next Week on', () => {
      expect(dayLabel('2026-12-25', '2026-12-22', undefined, { full: true })).toBe('Fri, 25.12.')
      expect(dayLabel('2026-12-25', '2026-12-22', SHOW_DATE, { full: true })).toBe('25.12.')
   })

   it('shows dates everywhere when preferred, tomorrow keeps its name', () => {
      expect(dayLabel('2026-12-23', '2026-12-22', SHOW_DATE)).toBe('tomorrow')
      expect(dayLabel('2026-12-25', '2026-12-22', SHOW_DATE)).toBe('25.12.')
   })

   it('dayName also names tomorrow, for the box title', () => {
      expect(dayName('2026-12-23', '2026-12-22')).toBe('Wed')
      expect(dayName('2026-12-23', '2026-12-22', SHOW_DATE)).toBe('23.12.')
   })
})
