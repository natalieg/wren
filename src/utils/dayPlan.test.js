import { describe, it, expect } from 'vitest'
import { canSpread, minutesWithoutDay, onDay, sessionsOf, suggestPlan, waitsForSession, withDayPlan } from './dayPlan'
import { dayLoads, fullDayMinutes } from './dayLoad'
import { LIMIT_HOURS, LIMIT_TASKS } from './nextUpLimit'
import { ACTIVE, BACKLOG, DONE, NEXTUP } from './constants'

const [WED, THU, FRI, SAT, SUN] = ['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27']
const TODAY = 'Wed Dec 23 2026'
// 3h, 1h30 done on Monday and Tuesday
const task = (extra = {}) => ({
   id: 1, label: 'Poster', time: 180, list: ACTIVE, trackedTime: 5400,
   trackedByDay: { 'Mon Dec 21 2026': 3600, 'Tue Dec 22 2026': 1800 }, ...extra,
})
// some minutes worked today on top
const worked = (minutes, extra) => task({
   trackedTime: 5400 + minutes * 60,
   trackedByDay: { 'Mon Dec 21 2026': 3600, 'Tue Dec 22 2026': 1800, [TODAY]: minutes * 60 }, ...extra,
})
const minutes = (t) => sessionsOf(t, WED).map(s => [s.day, s.minutes])

describe('sessions', () => {
   it('a missed day is time without a day again', () => {
      const t = task({ dayPlan: { '2026-12-22': 45, [FRI]: 30 } })
      expect(minutes(t)).toEqual([[FRI, 30]])
      expect(minutesWithoutDay(t, WED)).toBe(60)
   })

   it('extra time today comes off the next session, then the one after', () => {
      const dayPlan = { [WED]: 30, [THU]: 30, [FRI]: 30 }
      expect(minutes(worked(20, { dayPlan }))).toEqual([[WED, 30], [THU, 30], [FRI, 30]])
      expect(minutes(worked(50, { dayPlan }))).toEqual([[WED, 30], [THU, 10], [FRI, 30]])
      expect(minutes(worked(70, { dayPlan }))).toEqual([[WED, 30], [FRI, 20]])
   })

   it('uses up time without a day before it shortens a session', () => {
      expect(minutes(worked(50, { dayPlan: { [FRI]: 30 } }))).toEqual([[FRI, 30]])
   })

   it('finished tasks, habits and blocks have none', () => {
      const dayPlan = { [FRI]: 30 }
      expect(sessionsOf(task({ dayPlan, list: DONE }), WED)).toEqual([])
      expect(canSpread(task({ recurring: { active: true, id: 'h' } }))).toBe(false)
      expect(canSpread(task({ kind: 'block' }))).toBe(false)
   })
})

describe('what counts today', () => {
   it('only the part planned for today', () => {
      expect(onDay(worked(10, { dayPlan: { [WED]: 30, [FRI]: 60 } }), TODAY)).toMatchObject({ time: 30, trackedTime: 600 })
   })

   it('without a session today it is what has no other day', () => {
      expect(onDay(task({ dayPlan: { [FRI]: 30 } }), TODAY).time).toBe(60)
      expect(onDay(task(), TODAY).time).toBe(90)
   })

   it('waits when the next session is later', () => {
      expect(waitsForSession(task({ dayPlan: { [FRI]: 30 } }), WED)).toBe(true)
      expect(waitsForSession(task({ dayPlan: { [WED]: 30, [FRI]: 30 } }), WED)).toBe(false)
      expect(waitsForSession(task(), WED)).toBe(false)
   })
})

describe('withDayPlan', () => {
   it('a waiting task comes on its first session, clearing the plan clears that date', () => {
      const waiting = task({ list: BACKLOG, backlog: { bucket: NEXTUP, activationDate: null } })
      const planned = withDayPlan(waiting, { [FRI]: 30, [SAT]: 30 }, WED)
      expect(planned.backlog.activationDate).toBe(FRI)
      const cleared = withDayPlan(planned, {}, WED)
      expect(cleared.dayPlan).toBeUndefined()
      expect(cleared.backlog.activationDate).toBeNull()
   })
})

describe('suggestPlan and dayLoads', () => {
   const days = [WED, THU, FRI, SAT, SUN]

   it('puts everything on the emptiest days', () => {
      const loads = { [WED]: 240, [THU]: 330, [FRI]: 120, [SAT]: 60, [SUN]: 0 }
      expect(suggestPlan(task(), days, loads, WED)).toEqual({ [SUN]: 45, [SAT]: 45 })
      const big = suggestPlan(task({ time: 690 }), days, loads, WED)
      expect(Object.values(big).reduce((a, b) => a + b)).toBe(600)
   })

   it('counts day list, sessions, forecast and habits, but not the task itself', () => {
      const backlog = { bucket: NEXTUP, activationDate: null }
      const list = [
         task(),
         { id: 2, label: 'a', time: 40, list: ACTIVE },
         { id: 3, label: 'b', time: 60, list: BACKLOG, backlog: { ...backlog, activationDate: FRI }, dayPlan: { [FRI]: 20, [SAT]: 25 } },
         { id: 4, label: 'c', time: 50, list: BACKLOG, backlog },
         { id: 5, label: 'yoga', time: 15, list: ACTIVE, recurring: { active: true, id: 'h', rhythm: { type: 'everyN', n: 2 } } },
      ]
      expect(dayLoads(list, 1, days, { mode: LIMIT_TASKS, limit: 0 }))
         .toEqual({ [WED]: 55, [THU]: 50, [FRI]: 35, [SAT]: 25, [SUN]: 15 })
   })

   it('a full day follows the hour limit', () => {
      expect(fullDayMinutes({ mode: LIMIT_HOURS, limit: 4 })).toBe(240)
      expect(fullDayMinutes({ mode: LIMIT_TASKS, limit: 4 })).toBe(300)
   })
})
