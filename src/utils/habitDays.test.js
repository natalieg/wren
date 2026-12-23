import { describe, it, expect } from 'vitest'
import { doneDaysByHabit, habitStrip, backfillEntry, habitEntriesOn } from './habitDays'
import { shiftHabitCount } from './recurring'

const states = strip => strip.map(d => d.state)
const TODAY = '2026-12-13' // a Sunday

describe('doneDaysByHabit', () => {
   it('collects logical done days per habit, shifted by the rollover hour', () => {
      const history = [
         { date: 'x', tasks: [
            { id: 1, recurring: { id: 'h1' }, finishedTimestamp: new Date(2026, 11, 12, 14).toISOString() },
            { id: 2, recurring: { id: 'h1' }, finishedTimestamp: new Date(2026, 11, 13, 2).toISOString() },
            { id: 3, finishedTimestamp: new Date(2026, 11, 12, 9).toISOString() },
         ] },
      ]
      const byHabit = doneDaysByHabit(history, 4)
      expect([...byHabit.get('h1')]).toEqual(['2026-12-12'])
      expect(byHabit.size).toBe(1)
   })

   it('tolerates entries without tasks', () => {
      expect(doneDaysByHabit([{ date: 'x', breaks: [] }], 4).size).toBe(0)
   })
})

describe('habitStrip', () => {
   it('returns 7 days ending today', () => {
      const strip = habitStrip(new Set(), { type: 'daily' }, TODAY)
      expect(strip.map(d => d.day)).toEqual(['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'])
      expect(strip.at(-1).isToday).toBe(true)
   })

   it('daily: misses after the first done day, today is open', () => {
      const done = new Set(['2026-12-09', '2026-12-11'])
      expect(states(habitStrip(done, { type: 'daily' }, TODAY)))
         .toEqual(['rest', 'rest', 'done', 'missed', 'done', 'missed', 'open'])
   })

   it('everyN: days inside the gap are rest, overdue days are missed', () => {
      const done = new Set(['2026-12-07'])
      expect(states(habitStrip(done, { type: 'everyN', n: 3 }, TODAY)))
         .toEqual(['done', 'rest', 'rest', 'missed', 'missed', 'missed', 'open'])
   })

   it('weekdays: only chosen days can be missed', () => {
      const done = new Set(['2026-12-07']) // Monday
      const rhythm = { type: 'weekdays', days: [1, 3, 5] } // Mo We Fr
      expect(states(habitStrip(done, rhythm, TODAY)))
         .toEqual(['done', 'rest', 'missed', 'rest', 'missed', 'rest', 'rest'])
   })

   it('startDate counts as the first known day', () => {
      expect(states(habitStrip(new Set(), { type: 'daily' }, TODAY, { startDate: '2026-12-11' })))
         .toEqual(['rest', 'rest', 'rest', 'rest', 'missed', 'missed', 'open'])
   })

   it('paused days are rest, the day it resumes counts again', () => {
      const pauses = [{ from: '2026-12-09', to: '2026-12-12' }]
      expect(states(habitStrip(new Set(['2026-12-07']), { type: 'daily' }, TODAY, { pauses })))
         .toEqual(['done', 'missed', 'rest', 'rest', 'rest', 'missed', 'open'])
      expect(habitStrip(new Set(['2026-12-07']), { type: 'daily' }, TODAY, { pauses: [{ from: TODAY }] }).at(-1).state).toBe('rest')
   })

   it('done today wins over open', () => {
      expect(habitStrip(new Set([TODAY]), { type: 'daily' }, TODAY).at(-1).state).toBe('done')
   })
})

describe('backfill', () => {
   const habit = { id: 7, label: 'Yoga', time: 15, list: 'active', trackedTime: 900, recurring: { id: 'h1', count: 3 } }

   it('builds an entry that counts for that logical day', () => {
      const entry = backfillEntry(habit, '2026-12-10', 'new')
      expect(entry).toMatchObject({ id: 'new', label: 'Yoga', trackedTime: 0, backfilled: true, recurring: { id: 'h1' } })
      expect([...doneDaysByHabit([{ tasks: [entry] }], 4).get('h1')]).toEqual(['2026-12-10'])
   })

   it('finds the entries of that habit and day only', () => {
      const history = [{ tasks: [
         backfillEntry(habit, '2026-12-10', 'a'),
         backfillEntry(habit, '2026-12-11', 'b'),
         { ...backfillEntry(habit, '2026-12-10', 'c'), backfilled: false },
         backfillEntry({ ...habit, recurring: { id: 'h2' } }, '2026-12-10', 'd'),
      ] }]
      expect(habitEntriesOn(history, 'h1', '2026-12-10', 4).map(t => t.id)).toEqual(['a', 'c'])
   })
})

describe('shiftHabitCount', () => {
   it('shifts from the highest count and writes it to every copy', () => {
      const list = [
         { id: 1, recurring: { id: 'h1', count: 4 } },
         { id: 2, recurring: { id: 'h1', count: 3 } },
         { id: 3, recurring: { id: 'h2', count: 9 } },
      ]
      const next = shiftHabitCount(list, 'h1', 1)
      expect(next.map(t => t.recurring.count)).toEqual([5, 5, 9])
      expect(shiftHabitCount([{ id: 1, recurring: { id: 'h1', count: 0 } }], 'h1', -1)[0].recurring.count).toBe(0)
   })
})
