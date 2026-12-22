import { describe, it, expect } from 'vitest'
import { softDateFrom, withSoftDates, returnSoftDated, horizonBucket, closerBucket, advanceDated, WEEK_FROM_MONDAY, WEEK_IN_DAYS } from './softDates'
import { ACTIVE, BACKLOG, NEXTUP, NEXTWEEK, SOMEDAY } from './constants'

const TUE = '2026-12-22'
const task = (id, bucket, backlog = {}, extra = {}) =>
   ({ id, label: `T${id}`, time: 20, list: BACKLOG, backlog: { bucket, activationDate: null, ...backlog }, ...extra })

describe('softDateFrom', () => {
   it('is 7 days out by default', () => {
      expect(softDateFrom(TUE, WEEK_IN_DAYS)).toBe('2026-12-29')
   })

   it('is next Monday, but never the very next morning', () => {
      expect(softDateFrom(TUE, WEEK_FROM_MONDAY)).toBe('2026-12-28')
      expect(softDateFrom('2026-12-27', WEEK_FROM_MONDAY)).toBe('2027-01-04') // Sunday
      expect(softDateFrom('2026-12-28', WEEK_FROM_MONDAY)).toBe('2027-01-04') // Monday
   })
})

describe('bucket horizons', () => {
   it('maps days ahead to a bucket, 3 and 7 by default', () => {
      expect(horizonBucket('2026-12-25', TUE)).toBe(NEXTUP)
      expect(horizonBucket('2026-12-26', TUE)).toBe(NEXTWEEK)
      expect(horizonBucket('2026-12-29', TUE)).toBe(NEXTWEEK)
      expect(horizonBucket('2026-12-30', TUE)).toBe(SOMEDAY)
      expect(horizonBucket('2026-12-24', TUE, { nextUpDays: 1, nextWeekDays: 14 })).toBe(NEXTWEEK)
   })

   it('only moves dated tasks closer, never back out', () => {
      expect(closerBucket(task(1, SOMEDAY, { activationDate: '2026-12-24' }), TUE)).toBe(NEXTUP)
      expect(closerBucket(task(2, SOMEDAY, { activationDate: '2026-12-28' }), TUE)).toBe(NEXTWEEK)
      expect(closerBucket(task(3, NEXTUP, { activationDate: '2027-02-01' }), TUE)).toBeNull()
      expect(closerBucket(task(4, SOMEDAY), TUE)).toBeNull()
   })

   it('leaves habits alone and keeps the array when nothing moves', () => {
      const habit = task(1, SOMEDAY, { activationDate: '2026-12-23' }, { recurring: { active: true, id: 'h' } })
      const list = [habit, task(2, NEXTWEEK, { activationDate: '2027-01-20' })]
      expect(advanceDated(list, TUE)).toBe(list)
   })

   it('moves due tasks in place', () => {
      const list = [task(1, NEXTUP), task(2, SOMEDAY, { activationDate: '2026-12-23' }), task(3, NEXTWEEK)]
      const result = advanceDated(list, TUE)
      expect(result.map(t => t.backlog.bucket)).toEqual([NEXTUP, NEXTUP, NEXTWEEK])
   })
})

describe('withSoftDates', () => {
   it('gives undated Next Week tasks a soft date', () => {
      const [t] = withSoftDates([task(1, NEXTWEEK)], TUE, WEEK_IN_DAYS)
      expect(t.backlog.softDate).toBe('2026-12-29')
   })

   it('keeps an existing soft date', () => {
      const list = [task(1, NEXTWEEK, { softDate: '2026-12-24' })]
      expect(withSoftDates(list, TUE)).toBe(list)
   })

   it('takes the soft date from tasks that left Next Week or got a fixed date', () => {
      const list = [
         task(1, NEXTUP, { softDate: '2026-12-29' }),
         task(2, NEXTWEEK, { softDate: '2026-12-29', activationDate: '2026-12-25' }),
         task(3, SOMEDAY, { softDate: '2026-12-29' }),
      ]
      expect(withSoftDates(list, TUE).map(t => t.backlog.softDate)).toEqual([null, null, null])
   })

   it('leaves habits and other lists alone', () => {
      const list = [
         task(1, NEXTWEEK, {}, { recurring: { active: true, id: 'h' } }),
         { id: 2, label: 'A', time: 20, list: ACTIVE },
      ]
      expect(withSoftDates(list, TUE)).toBe(list)
   })
})

describe('returnSoftDated', () => {
   it('sends due Next Week tasks to the end of Next Up', () => {
      const list = [task(1, NEXTWEEK, { softDate: TUE }), task(2, NEXTUP), task(3, NEXTWEEK, { softDate: '2026-12-29' })]
      const result = returnSoftDated(list, TUE)
      expect(result.map(t => t.id)).toEqual([2, 3, 1])
      expect(result[2].backlog).toMatchObject({ bucket: NEXTUP, softDate: null })
      expect(result[1].backlog.bucket).toBe(NEXTWEEK)
   })
})
