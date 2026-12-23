import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import useTimeAlert from './useTimeAlert'
import { playTimerSound } from '../utils/playSound'
import { ACTIVE } from '../utils/constants'
import { addDays, dayKeyToString, logicalDayKey } from '../utils/rollover'

vi.mock('../utils/playSound', () => ({ playTimerSound: vi.fn() }))
beforeEach(() => playTimerSound.mockClear())

const task = (extra) => ({ id: 1, label: 'A', list: ACTIVE, time: 10, trackedTime: 0, ...extra })

// starts the task, then goes through the seconds of the running timer
function run(first, ...later) {
   const { rerender } = renderHook(({ t, id, s }) => useTimeAlert([t], id, s), { initialProps: { t: first, id: null, s: 0 } })
   rerender({ t: first, id: 1, s: 0 })
   for (const step of later) {
      const { t = first, s } = typeof step === 'number' ? { s: step } : step
      rerender({ t, id: 1, s })
   }
   return playTimerSound.mock.calls.length
}

describe('useTimeAlert', () => {
   it('rings once when the planned time is over', () => {
      expect(run(task(), 599, 600)).toBe(0)
      expect(run(task(), 600, 601, 602)).toBe(1)
   })

   it('stays quiet when the task was already over at the start', () => {
      expect(run(task({ trackedTime: 700 }), 1, 2)).toBe(0)
   })

   it('stays quiet without a planned time', () => {
      expect(run(task({ time: 0 }), 1, 2)).toBe(0)
      expect(run(task({ time: null }), 1, 2)).toBe(0)
   })

   it("stays quiet when today's part was already used up at the start", () => {
      const today = logicalDayKey(new Date(), 4)
      const used = task({ time: 60, trackedTime: 1260, trackedByDay: { [dayKeyToString(today)]: 1260 }, dayPlan: { [today]: 20, [addDays(today, 1)]: 30 } })
      expect(run(used, 1, 2)).toBe(0)
   })

   it('with the rest planned for later days it rings at the end of the whole task', () => {
      const today = logicalDayKey(new Date(), 4)
      // 20 min planned, 4:00 worked, the other 16 on tomorrow
      const later = task({ time: 20, trackedTime: 240, trackedByDay: { [dayKeyToString(today)]: 240 }, dayPlan: { [addDays(today, 1)]: 16 } })
      expect(run(later, 1, 2, 959)).toBe(0)
      expect(run(later, 1, 2, 961)).toBe(1)
   })

   it('more planned time while running makes it ring again at the new end', () => {
      expect(run(task(), 601, { t: task({ time: 20 }), s: 602 }, { t: task({ time: 20 }), s: 1201 })).toBe(2)
   })
})
