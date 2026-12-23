import { describe, it, expect } from 'vitest'
import { historyByDay } from './workdays'
import { computeWeekStats, weekStart } from './weekStats'
import { ACTIVE, DONE } from './constants'

const MON = 'Mon Oct 19 2026', TUE = 'Tue Oct 20 2026', WED = 'Wed Oct 21 2026'
const split = { [MON]: 3600, [TUE]: 1800, [WED]: 1200 }
const rows = (days) => days.map(d => [d.date, d.tasks.map(t => [t.label, t.minutes, !!t.workedOn, t.soFar])])

describe('historyByDay', () => {
   it('spreads a finished task over the days it was worked on, nothing counts twice', () => {
      const poster = { id: 1, label: 'Poster', time: 180, list: DONE, trackedTime: 6600, trackedByDay: split }
      const days = historyByDay([{ date: WED, tasks: [poster] }, { date: MON, tasks: [], breaks: [{ trackedTime: 300 }] }], [poster])
      expect(rows(days)).toEqual([
         [WED, [['Poster', 20, false, 110]]],
         [TUE, [['Poster', 30, true, 90]]],
         [MON, [['Poster', 60, true, 60]]],
      ])
      expect(days[2].breaks).toHaveLength(1)
      const stats = computeWeekStats(weekStart(new Date(WED)), days)
      expect(stats.totalFocusedMinutes).toBe(110)
      expect(stats.days.map(d => d.taskCount).slice(0, 3)).toEqual([0, 0, 1])
   })

   it('open tasks show up where they were worked on', () => {
      const open = { id: 2, label: 'Book', time: 100, list: ACTIVE, trackedTime: 1830, trackedByDay: { [TUE]: 1800, [WED]: 30 } }
      expect(rows(historyByDay([], [open]))).toEqual([[TUE, [['Book', 30, true, 30]]]])
   })

   it('entries without a split stay as they were', () => {
      const old = { id: 3, label: 'Old', time: 25, trackedTime: 3000 }
      const untracked = { id: 4, label: 'Tick', time: 25, trackedTime: 0 }
      expect(rows(historyByDay([{ date: MON, tasks: [old, untracked] }], [])))
         .toEqual([[MON, [['Old', 50, false, undefined], ['Tick', 25, false, undefined]]]])
   })
})
