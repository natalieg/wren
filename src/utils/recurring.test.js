import { describe, it, expect } from 'vitest'
import { newHabit, startRecurring, isRecurring, nextOccurrence, hasOtherOccurrence, hasOpenOccurrence, reviveOrphanedHabits, groupHabits, nextDueDay, rhythmOf, rhythmLabel, setHabitRhythm, patchHabit } from './recurring'
import { ACTIVE, BACKLOG, DONE, NEXTUP, SOMEDAY } from './constants'

const habitTask = (overrides = {}) => ({
   id: 1,
   label: 'Yoga',
   time: 15,
   list: DONE,
   trackedTime: 2700,
   finishedTimestamp: '2026-08-10T18:00:00.000Z',
   startedAt: '2026-08-10T17:15:00.000Z',
   previousList: ACTIVE,
   recurring: { active: true, id: 'habit-1', count: 3 },
   ...overrides,
})

describe('isRecurring', () => {
   it('is false for a paused habit, so it can rest without losing its tasks', () => {
      expect(isRecurring(habitTask({ recurring: { active: false, id: 'habit-1' } }))).toBe(false)
   })

   it('is false for a plain task and for nothing at all', () => {
      expect(isRecurring(habitTask({ recurring: undefined }))).toBe(false)
      expect(isRecurring(undefined)).toBe(false)
   })
})

describe('nextOccurrence', () => {
   it('carries what the habit defines and nothing from the round that ended', () => {
      const next = nextOccurrence(habitTask())

      expect(next).toMatchObject({ label: 'Yoga', time: 15, list: ACTIVE })
      expect(next.recurring).toEqual({ active: true, id: 'habit-1', count: 3 })
      expect(next.trackedTime).toBeUndefined()
      expect(next.finishedTimestamp).toBeUndefined()
      expect(next.startedAt).toBeUndefined()
      expect(next.previousList).toBeUndefined()
   })

   // its own id is what keeps yesterday's history entry unreachable from today's task
   it('gets a fresh task id but keeps the habit id', () => {
      const next = nextOccurrence(habitTask())
      expect(next.id).not.toBe(1)
      expect(next.recurring.id).toBe('habit-1')
   })

   it('stays in its project', () => {
      expect(nextOccurrence(habitTask({ project: 'p1' })).project).toBe('p1')
   })

   it('can be parked in a bucket instead of going straight to the day list', () => {
      const next = nextOccurrence(habitTask(), { list: BACKLOG, bucket: NEXTUP })
      expect(next).toMatchObject({ list: BACKLOG, backlog: { bucket: NEXTUP, activationDate: null } })
   })

   it('keeps the daily pinned time, but not the dated pin of the round that ended', () => {
      const next = nextOccurrence(habitTask({
         fixedStart: '2026-08-09T12:00:00.000Z',
         recurring: { active: true, id: 'habit-1', fixedTime: '14:00' },
      }))

      expect(next.recurring.fixedTime).toBe('14:00')
      expect(next.fixedStart).toBeUndefined()
   })
})

describe('occurrence lookups', () => {
   it('hasOtherOccurrence ignores the task being asked about', () => {
      const task = habitTask()
      expect(hasOtherOccurrence([task], task)).toBe(false)
      expect(hasOtherOccurrence([task, habitTask({ id: 2 })], task)).toBe(true)
   })

   it('hasOpenOccurrence only counts tasks that are not finished', () => {
      expect(hasOpenOccurrence([habitTask()], 'habit-1')).toBe(false)
      expect(hasOpenOccurrence([habitTask({ id: 2, list: ACTIVE })], 'habit-1')).toBe(true)
   })

   it('never matches on a missing habit id', () => {
      expect(hasOpenOccurrence([habitTask({ list: ACTIVE })], undefined)).toBe(false)
   })
})

// clearing out finished tasks is routine housekeeping; ending a recurrence while doing
// it is not, so a habit losing its last task gets a replacement
describe('reviveOrphanedHabits', () => {
   const parked = { list: BACKLOG, bucket: SOMEDAY }

   it('replaces a habit whose last task is being removed', () => {
      const revived = reviveOrphanedHabits([], [habitTask()], parked)

      expect(revived).toHaveLength(1)
      expect(revived[0]).toMatchObject({ label: 'Yoga', list: BACKLOG })
      expect(revived[0].backlog.bucket).toBe(SOMEDAY)
   })

   it('replaces nothing when the habit still has a task elsewhere', () => {
      const survivor = habitTask({ id: 2, list: ACTIVE })
      expect(reviveOrphanedHabits([survivor], [habitTask()], parked)).toEqual([])
   })

   it('makes one replacement when several finished days go at once', () => {
      const removed = [habitTask(), habitTask({ id: 2 }), habitTask({ id: 3 })]
      expect(reviveOrphanedHabits([], removed, parked)).toHaveLength(1)
   })

   it('keeps habits apart', () => {
      const other = habitTask({ id: 2, recurring: { active: true, id: 'habit-2', count: 0 } })
      expect(reviveOrphanedHabits([], [habitTask(), other], parked)).toHaveLength(2)
   })

   it('leaves paused habits and plain tasks to be deleted', () => {
      const paused = habitTask({ id: 2, recurring: { active: false, id: 'habit-2' } })
      const plain = habitTask({ id: 3, recurring: undefined })
      expect(reviveOrphanedHabits([], [paused, plain], parked)).toEqual([])
   })
})

describe('groupHabits', () => {
   it('gives one entry per habit, the open task standing for it', () => {
      const done = habitTask({ id: 1, recurring: { active: true, id: 'habit-1', count: 3 } })
      const open = habitTask({ id: 2, list: ACTIVE, recurring: { active: true, id: 'habit-1', count: 3 } })
      const habits = groupHabits([done, open])
      expect(habits).toHaveLength(1)
      expect(habits[0]).toEqual({ id: 'habit-1', task: open, count: 3 })
   })

   it('falls back to the finished task when no open one exists', () => {
      const done = habitTask()
      expect(groupHabits([done])[0]).toMatchObject({ task: done })
   })

   it('leaves out plain tasks and paused habits', () => {
      const plain = habitTask({ id: 2, recurring: undefined })
      const paused = habitTask({ id: 3, recurring: { active: false, id: 'habit-2' } })
      expect(groupHabits([plain, paused])).toEqual([])
   })

   it('counts 0 for legacy habits without a count', () => {
      const legacy = habitTask({ list: ACTIVE, recurring: { active: true, id: 'habit-1' } })
      expect(groupHabits([legacy])[0]).toMatchObject({ count: 0 })
   })
})

// 2026-08-10 is a Monday
describe('nextDueDay', () => {
   it('is the next day for daily and for legacy habits without a rhythm', () => {
      expect(nextDueDay({ type: 'daily' }, '2026-08-10')).toBe('2026-08-11')
      expect(nextDueDay(rhythmOf({ active: true, id: 'h' }), '2026-08-10')).toBe('2026-08-11')
   })

   it('counts every x days from the day it was done', () => {
      expect(nextDueDay({ type: 'everyN', n: 3 }, '2026-08-10')).toBe('2026-08-13')
   })

   it('crosses month ends', () => {
      expect(nextDueDay({ type: 'everyN', n: 2 }, '2026-08-31')).toBe('2026-09-02')
   })

   it('finds the next chosen weekday, never the same day', () => {
      const monWedFri = { type: 'weekdays', days: [1, 3, 5] }
      expect(nextDueDay(monWedFri, '2026-08-10')).toBe('2026-08-12')
      expect(nextDueDay(monWedFri, '2026-08-14')).toBe('2026-08-17')
      expect(nextDueDay({ type: 'weekdays', days: [1] }, '2026-08-10')).toBe('2026-08-17')
   })
})

describe('rhythmLabel', () => {
   it('reads each rhythm in short form, weekdays Monday first', () => {
      expect(rhythmLabel({ type: 'daily' })).toBe('daily')
      expect(rhythmLabel({ type: 'everyN', n: 3 })).toBe('every 3 days')
      expect(rhythmLabel({ type: 'weekdays', days: [0, 1, 3] })).toBe('Mo We Su')
   })
})

describe('newHabit', () => {
   const today = '2026-08-10' // a Monday

   it('starts today when daily or every x days', () => {
      const habit = newHabit(' Yoga ', 15, { type: 'everyN', n: 3 }, today)
      expect(habit).toMatchObject({ label: 'Yoga', time: 15, list: ACTIVE, recurring: { active: true, rhythm: { type: 'everyN', n: 3 }, startDate: today } })
      expect(habit.recurring.id).toBeTruthy()
      expect(newHabit('Yoga', 15, { type: 'daily' }, today).list).toBe(ACTIVE)
   })

   it('with weekdays it waits for the first of them', () => {
      expect(newHabit('Yoga', 15, { type: 'weekdays', days: [1, 3] }, today).list).toBe(ACTIVE)
      expect(newHabit('Yoga', 15, { type: 'weekdays', days: [3, 5] }, today))
         .toMatchObject({ list: BACKLOG, backlog: { activationDate: '2026-08-12' } })
   })
})

describe('setHabitRhythm', () => {
   it('sets the rhythm on every task of the habit and keeps an existing start date', () => {
      const a = habitTask({ id: 1, recurring: { active: true, id: 'habit-1', startDate: '2026-01-01' } })
      const b = habitTask({ id: 2, list: ACTIVE, recurring: { active: true, id: 'habit-1' } })
      const other = habitTask({ id: 3, recurring: { active: true, id: 'habit-2' } })
      const rhythm = { type: 'everyN', n: 2 }
      const [na, nb, no] = setHabitRhythm([a, b, other], 'habit-1', rhythm, '2026-08-10')
      expect(na.recurring).toMatchObject({ rhythm, startDate: '2026-01-01' })
      expect(nb.recurring).toMatchObject({ rhythm, startDate: '2026-08-10' })
      expect(no).toBe(other)
   })

   it('resets the postponed count, the lifetime number stays', () => {
      const habit = habitTask({ list: ACTIVE, postponed: 3, recurring: { active: true, id: 'habit-1', postponedTotal: 5 } })
      const [next] = setHabitRhythm([habit], 'habit-1', { type: 'everyN', n: 2 }, '2026-08-10')
      expect(next.postponed).toBeUndefined()
      expect(next.recurring.postponedTotal).toBe(5)
   })
})

describe('rhythm log', () => {
   const daily = { type: 'daily' }
   const every = (n) => ({ type: 'everyN', n })
   const start = (extra) => [habitTask({ recurring: { active: true, id: 'habit-1', startDate: '2026-08-01', rhythm: daily, ...extra } })]
   const change = (list, rhythm, day) => setHabitRhythm(list, 'habit-1', rhythm, day)
   const logOf = ([task]) => task.recurring.rhythmLog

   it('remembers since when each rhythm counts, and the next round keeps it', () => {
      const list = change(change(start(), every(3), '2026-08-10'), every(2), '2026-08-20')
      const log = [{ from: '2026-08-01', rhythm: daily }, { from: '2026-08-10', rhythm: every(3) }, { from: '2026-08-20', rhythm: every(2) }]
      expect(logOf(list)).toEqual(log)
      expect(nextOccurrence(list[0]).recurring.rhythmLog).toEqual(log)
   })

   it('only keeps the last change of a day, trying around and going back leaves no trace', () => {
      const tried = change(change(start(), every(2), '2026-08-10'), every(5), '2026-08-10')
      expect(logOf(tried)).toHaveLength(2)
      expect(logOf(tried)[1].rhythm).toEqual(every(5))
      expect(logOf(change(tried, daily, '2026-08-10'))).toEqual([{ from: '2026-08-01', rhythm: daily }])
   })

   it('an old habit without a start date counts since ever', () => {
      expect(logOf(change(start({ startDate: undefined, rhythm: undefined }), every(2), '2026-08-10'))[0]).toEqual({ from: null, rhythm: daily })
   })

   it('a habit switched off and on again with another rhythm is logged too', () => {
      const [off] = start({ active: false })
      expect(startRecurring(off, every(2), '2026-08-10').rhythmLog).toHaveLength(2)
      expect(startRecurring({ label: 'new' }, every(2), '2026-08-10').rhythmLog).toBeUndefined()
   })
})

it('the next round of a habit starts without a postponed count, the lifetime number moves along', () => {
   const next = nextOccurrence(habitTask({ postponed: 3, recurring: { active: true, id: 'habit-1', postponedTotal: 5 } }))
   expect(next.postponed).toBeUndefined()
   expect(next.recurring.postponedTotal).toBe(5)
})

describe('habit notes on the next occurrence', () => {
   const notes = '✅ dishes\n🟦 laundry'

   it('carries notes by default with the checklist reset', () => {
      const next = nextOccurrence(habitTask({ notes }))
      expect(next.notes).toBe('🟦 dishes\n🟦 laundry')
   })

   it('leaves notes behind once the habit switched carrying off', () => {
      const next = nextOccurrence(habitTask({ notes, recurring: { active: true, id: 'habit-1', carryNotes: false } }))
      expect(next.notes).toBeUndefined()
   })

   it('patchHabit switches it for every task of the habit only', () => {
      const a = habitTask({ id: 1 })
      const other = habitTask({ id: 2, recurring: { active: true, id: 'habit-2' } })
      const [na, no] = patchHabit([a, other], 'habit-1', { carryNotes: false })
      expect(na.recurring.carryNotes).toBe(false)
      expect(no).toBe(other)
   })
})
