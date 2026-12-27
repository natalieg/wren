import { describe, it, expect } from 'vitest'
import { ACTIVE, DONE } from './constants'
import { onDay } from './dayPlan'
import { minutesOpen } from './subtasks'
import { addTrackedToday } from './trackedByDay'

describe('onDay', () => {
   const task = { time: 180, list: ACTIVE, trackedTime: 6000, trackedByDay: { 'Mon Oct 19 2026': 3600, 'Tue Oct 20 2026': 1800, 'Wed Oct 21 2026': 600 } }

   it('only that day counts, planned is what was left that morning', () => {
      expect(onDay(task, 'Wed Oct 21 2026')).toMatchObject({ trackedTime: 600, time: 90 })
      expect(onDay({ ...task, time: 60 }, 'Wed Oct 21 2026').time).toBe(0)
      expect(minutesOpen(task)).toBe(80)
   })

   it('a finished task without time on its last day adds nothing there', () => {
      const done = { time: 180, list: DONE, trackedTime: 3600, trackedByDay: { 'Mon Oct 19 2026': 3600 } }
      expect(onDay(done, 'Tue Oct 20 2026')).toMatchObject({ trackedTime: 0, time: 0 })
   })

   it('leaves tasks alone that never saw another day', () => {
      const undated = { time: 30, list: ACTIVE, trackedTime: 600 }
      expect(onDay(undated, 'Wed Oct 21 2026')).toBe(undated)
   })
})

const morning = new Date(2026, 9, 20, 10, 0).getTime()
const today = new Date(2026, 9, 20).toDateString()

describe('addTrackedToday', () => {
   it('adds onto today, keeping other days', () => {
      const task = { trackedByDay: { 'Fri Oct 16 2026': 300, [today]: 60 } }
      expect(addTrackedToday(task, 120, morning, 4).trackedByDay).toEqual({ 'Fri Oct 16 2026': 300, [today]: 180 })
   })

   it('starts the split on a legacy task without one', () => {
      expect(addTrackedToday({ trackedTime: 999 }, 60, morning, 4).trackedByDay).toEqual({ [today]: 60 })
   })

   it('books time before the rollover hour on the previous day', () => {
      const lateNight = new Date(2026, 9, 21, 2, 0).getTime()
      expect(addTrackedToday({}, 60, lateNight, 4).trackedByDay).toEqual({ [today]: 60 })
   })

   it('takes a correction downwards from today, never below 0', () => {
      expect(addTrackedToday({ trackedByDay: { [today]: 100 } }, -500, morning, 4).trackedByDay).toEqual({ [today]: 0 })
   })
})
