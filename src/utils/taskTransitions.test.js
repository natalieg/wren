import { describe, it, expect } from 'vitest'
import { applyListChange, entersAtEnd, entersAtStart, countDragPostpone, countUnfinishedHabits } from './taskTransitions'
import { ACTIVE, BACKLOG, DONE, NEXTUP, SOMEDAY } from './constants'

const activeTask = { id: 1, label: 'A', time: 10, list: ACTIVE }
const backlogTask = { id: 2, label: 'B', time: 10, list: BACKLOG, backlog: { bucket: SOMEDAY, activationDate: null } }

describe('applyListChange', () => {
   it('returns the same task when the target list is the current one', () => {
      expect(applyListChange(activeTask, ACTIVE)).toBe(activeTask)
   })

   describe('entering done', () => {
      it('records the list it came from and stamps the finish time', () => {
         const next = applyListChange(activeTask, DONE)
         expect(next.list).toBe(DONE)
         expect(next.previousList).toBe(ACTIVE)
         expect(next.finishedTimestamp).toBeInstanceOf(Date)
      })

      it('keeps the bucket of a parked task so un-finishing can put it back', () => {
         const next = applyListChange(backlogTask, DONE)
         expect(next.previousList).toBe(BACKLOG)
         expect(next.backlog).toMatchObject({ bucket: SOMEDAY })
      })
   })

   describe('leaving done', () => {
      // the bug this whole table exists for: any way out of done has to clear these,
      // not just the checkbox — the edit panel and drag & drop used to skip them
      it('clears finishedTimestamp and previousList on the way to active', () => {
         const done = applyListChange(activeTask, DONE)
         const next = applyListChange(done, ACTIVE)
         expect(next.list).toBe(ACTIVE)
         expect(next.finishedTimestamp).toBeNull()
         expect(next.previousList).toBeUndefined()
      })

      it('restores the original bucket when going back to the backlog', () => {
         const done = applyListChange(backlogTask, DONE)
         const next = applyListChange(done, BACKLOG)
         expect(next.finishedTimestamp).toBeNull()
         expect(next.backlog).toMatchObject({ bucket: SOMEDAY, activationDate: null })
      })
   })

   describe('backlog', () => {
      it('defaults to the nextUp bucket', () => {
         const next = applyListChange(activeTask, BACKLOG)
         expect(next.backlog).toEqual({ bucket: NEXTUP, activationDate: null })
      })

      it('takes an explicit bucket over the default', () => {
         const next = applyListChange(activeTask, BACKLOG, { bucket: SOMEDAY })
         expect(next.backlog).toMatchObject({ bucket: SOMEDAY })
      })

      it('carries activationDate through a done round trip, it belongs to the task', () => {
         const withDate = { ...backlogTask, backlog: { bucket: SOMEDAY, activationDate: '2026-09-01' } }
         const next = applyListChange(applyListChange(withDate, DONE), BACKLOG)
         expect(next.backlog).toEqual({ bucket: SOMEDAY, activationDate: '2026-09-01' })
      })

      it('counts a postpone when the task leaves the day list', () => {
         expect(applyListChange(activeTask, BACKLOG).postponed).toBe(1)
         expect(applyListChange({ ...activeTask, postponed: 2 }, BACKLOG).postponed).toBe(3)
      })

      it('a habit also counts a lifetime number, older ones start from what they have', () => {
         const habit = { ...activeTask, postponed: 2, recurring: { active: true, id: 'h' } }
         expect(applyListChange(habit, BACKLOG)).toMatchObject({ postponed: 3, recurring: { postponedTotal: 3 } })
         const replanned = { ...habit, postponed: undefined, recurring: { ...habit.recurring, postponedTotal: 5 } }
         expect(applyListChange(replanned, BACKLOG)).toMatchObject({ postponed: 1, recurring: { postponedTotal: 6 } })
         expect(applyListChange(activeTask, BACKLOG).recurring?.postponedTotal).toBeUndefined()
      })

      it('counts once per day, coming back the same day takes it back', () => {
         const away = applyListChange({ ...activeTask, postponed: 1 }, BACKLOG)
         expect(away.postponed).toBe(2)
         const back = applyListChange(away, ACTIVE)
         expect(back.postponed).toBe(1)
         expect(applyListChange(back, BACKLOG).postponed).toBe(2)
         expect(applyListChange(applyListChange(activeTask, BACKLOG), ACTIVE).postponed).toBeUndefined()
      })

      it('keeps the count when the next day brings the task back', () => {
         const away = applyListChange(activeTask, BACKLOG)
         expect(applyListChange({ ...away, postponedOn: '2020-01-01' }, ACTIVE).postponed).toBe(1)
         const next = applyListChange(away, ACTIVE, { newDay: true })
         expect(next.postponed).toBe(1)
         expect(applyListChange(next, BACKLOG).postponed).toBe(2)
      })

      it('a habit remembers the day it was postponed, unless it comes back', () => {
         const habit = { ...activeTask, recurring: { active: true, id: 'h', postponedDays: ['2020-01-01'] } }
         const away = applyListChange(habit, BACKLOG)
         expect(away.recurring.postponedDays).toEqual(['2020-01-01', away.postponedOn])
         expect(applyListChange(away, ACTIVE).recurring.postponedDays).toEqual(['2020-01-01'])
         expect(applyListChange(away, ACTIVE, { newDay: true }).recurring.postponedDays).toHaveLength(2)
         expect(applyListChange(activeTask, BACKLOG).recurring).toBeUndefined()
      })

      it('takes the lifetime number of a habit back too', () => {
         const habit = { ...activeTask, postponed: 1, recurring: { active: true, id: 'h', postponedTotal: 5 } }
         const back = applyListChange(applyListChange(habit, BACKLOG), ACTIVE)
         expect(back).toMatchObject({ postponed: 1, recurring: { postponedTotal: 5 } })
      })

      it('does not count un-finishing back into the backlog as a postpone', () => {
         const done = applyListChange(backlogTask, DONE)
         expect(applyListChange(done, BACKLOG).postponed).toBeUndefined()
      })

      it('is a no-op within the backlog — bucket changes are not a list change', () => {
         expect(applyListChange(backlogTask, BACKLOG, { bucket: NEXTUP })).toBe(backlogTask)
      })
   })

   it('clears the bucket when a parked task becomes active', () => {
      const next = applyListChange(backlogTask, ACTIVE)
      expect(next.list).toBe(ACTIVE)
      expect(next.backlog).toBeUndefined()
   })

   it('never mutates the task it was given', () => {
      const original = { ...activeTask }
      applyListChange(activeTask, DONE)
      expect(activeTask).toEqual(original)
   })
})

// recurring.count answers "how many times have I actually done this", so it is tied to
// finishing a task, not to the rollover that starts the next occurrence
describe('recurring completion count', () => {
   const habit = { id: 3, label: 'Yoga', time: 15, list: ACTIVE, recurring: { active: true, id: 'h1' } }

   it('counts a completion when the task is finished', () => {
      expect(applyListChange(habit, DONE).recurring.count).toBe(1)
   })

   it('counts up across repeats', () => {
      const done = applyListChange({ ...habit, recurring: { ...habit.recurring, count: 4 } }, DONE)
      expect(done.recurring.count).toBe(5)
   })

   it('takes the completion back when the task is un-ticked', () => {
      const done = applyListChange(habit, DONE)
      expect(applyListChange(done, ACTIVE).recurring.count).toBe(0)
   })

   it('does not go negative on legacy tasks that never had a count', () => {
      const done = { ...habit, list: DONE, recurring: { active: true, id: 'h1' } }
      expect(applyListChange(done, ACTIVE).recurring.count).toBe(0)
   })

   it('leaves non-recurring tasks without the field', () => {
      expect(applyListChange(activeTask, DONE).recurring).toBeUndefined()
   })
})

describe('entersAtEnd', () => {
   it('is true for active — re-joining the queue means joining at the back', () => {
      expect(entersAtEnd(ACTIVE)).toBe(true)
   })

   it('is false for lists that keep the task in place', () => {
      expect(entersAtEnd(BACKLOG)).toBe(false)
      expect(entersAtEnd(DONE)).toBe(false)
   })
})

describe('countDragPostpone', () => {
   const parked = { ...activeTask, list: BACKLOG, backlog: { bucket: NEXTUP, activationDate: null } }

   it('counts once when a drag from the day list ended in the backlog', () => {
      expect(countDragPostpone([parked], 1, ACTIVE)[0].postponed).toBe(1)
   })

   it('dragging it back the same day takes it back', () => {
      const [away] = countDragPostpone([parked], 1, ACTIVE)
      expect(countDragPostpone([{ ...away, list: ACTIVE }], 1, BACKLOG)[0].postponed).toBeUndefined()
   })

   it('ignores drags that started elsewhere or ended on the day list', () => {
      expect(countDragPostpone([parked], 1, BACKLOG)[0].postponed).toBeUndefined()
      expect(countDragPostpone([activeTask], 1, ACTIVE)[0].postponed).toBeUndefined()
   })
})

it('countUnfinishedHabits counts only habits still open on the day list', () => {
   const recurring = { active: true, id: 'h' }
   const list = [{ ...activeTask, recurring }, activeTask, { ...backlogTask, recurring }, { ...activeTask, list: DONE, recurring }]
   expect(countUnfinishedHabits(list).map(t => t.postponed)).toEqual([1, undefined, undefined, undefined])
})

describe('entersAtStart', () => {
   it('puts tasks postponed from the day list at the front of the backlog', () => {
      expect(entersAtStart(BACKLOG, ACTIVE)).toBe(true)
      expect(entersAtStart(BACKLOG, DONE)).toBe(false)
   })
})
