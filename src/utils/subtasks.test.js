import { describe, it, expect } from 'vitest'
import { applySubtasks, countCheckboxes, extractCheckboxes, isTimeSynced, parseSubtask, setPlannedTime, setTimeSync, takeCheckboxLine, tickedMinutes, withEmptyBox, withoutEmptyBoxes, withSyncedTime } from './subtasks'
import { nextOccurrence } from './recurring'
import { ACTIVE, DONE } from './constants'

const sub = (label, time = null, done = false) => ({ id: label, label, time, done })

describe('parseSubtask', () => {
   it.each([
      ['sketch 30m', 'sketch', 30],
      ['sketch 30 min', 'sketch', 30],
      ['clean line art 1h', 'clean line art', 60],
      ['paint 1,5h', 'paint', 90],
      ['read chapter 3', 'read chapter 3', null],
      ['sketch', 'sketch', null],
      ['30m', '30m', null],
   ])('%s', (text, label, time) => {
      expect(parseSubtask(text)).toMatchObject({ label, time, done: false })
   })
})

describe('checkboxes in notes', () => {
   it('extracts all of them and keeps the rest', () => {
      const notes = 'first\n🟦 a 10m\n✅ b\n[ ] c\n🟦 \nlast'
      expect(countCheckboxes(notes)).toBe(3)
      const { subtasks, notes: rest } = extractCheckboxes(notes)
      expect(subtasks.map(s => [s.label, s.time, s.done])).toEqual([['a', 10, false], ['b', null, true], ['c', null, false]])
      expect(rest).toBe('first\nlast')
   })

   it('adds one empty box and cleans it up again', () => {
      expect(withEmptyBox('')).toBe('🟦 ')
      expect(withEmptyBox('a')).toBe('a\n🟦 ')
      expect(withEmptyBox('a\n🟦 ')).toBe('a\n🟦 ')
      expect(withoutEmptyBoxes('a\n🟦 \n🟦 b')).toBe('a\n🟦 b')
   })

   it('takes only the open line under the cursor and leaves an empty box', () => {
      const text = 'one\n[] two 5m\nthree'
      expect(takeCheckboxLine(text, 8)).toMatchObject({ subtask: { label: 'two', time: 5 }, notes: 'one\n🟦 \nthree', cursor: 7 })
      expect(takeCheckboxLine(text, 1)).toBeNull()
      expect(takeCheckboxLine('✅ done', 6)).toBeNull()
      expect(takeCheckboxLine('🟦 ', 3)).toBeNull()
   })
})

describe('synced time', () => {
   const task = { id: 1, label: 'A', time: 180, list: ACTIVE, subtasks: [sub('a', 30, true), sub('b', 45), sub('c')] }

   it('is the sum of the subtasks, the old time comes back', () => {
      const synced = withSyncedTime(task, true)
      expect(synced).toMatchObject({ time: 75, ownTime: 180 })
      expect(withSyncedTime({ ...synced, subtasks: [] }, true).time).toBe(180)
      expect(setTimeSync(synced, false)).toMatchObject({ time: 180, syncTime: false })
      expect(tickedMinutes(task)).toBe(30)
   })

   it('leaves the time alone without subtask times or when switched off', () => {
      expect(withSyncedTime({ ...task, subtasks: [sub('c')] }, true).time).toBe(180)
      expect(withSyncedTime(task, false).time).toBe(180)
      expect(withSyncedTime({ ...task, syncTime: false }, true).time).toBe(180)
   })

   it('a time typed by hand switches the sync off', () => {
      expect(setPlannedTime(withSyncedTime(task, true), 60, true)).toMatchObject({ time: 60, syncTime: false })
      expect(setPlannedTime({ id: 1, time: 10 }, 60, true)).toEqual({ id: 1, time: 60 })
   })

   it('is off by default for synching copies', () => {
      expect(isTimeSynced({ noteSynch: true }, true)).toBe(false)
      expect(isTimeSynced({ noteSynch: true, syncTime: true }, true)).toBe(true)
   })
})

describe('applySubtasks', () => {
   const list = [
      { id: 1, label: 'A', time: 20, list: ACTIVE, noteSynch: true },
      { id: 2, label: 'A 2', time: 30, list: ACTIVE, noteSynch: true, notes: 'x' },
      { id: 3, label: 'A 3', time: 30, list: DONE },
      { id: 4, label: 'B', time: 30, list: ACTIVE },
   ]

   it('open copies share subtasks and notes, not their time', () => {
      const subtasks = [sub('a', 50, true)]
      const next = applySubtasks(list, 1, { subtasks, notes: '' }, true)
      expect(next[1]).toMatchObject({ subtasks, notes: '', time: 30 })
      expect(next[0].time).toBe(20)
      expect(next.slice(2)).toEqual(list.slice(2))
      expect(applySubtasks(list, 4, { subtasks }, true)[0]).toBe(list[0])
   })
})

describe('habits', () => {
   const habit = { id: 1, label: 'Yoga', time: 25, ownTime: 40, list: DONE, subtasks: [sub('warm up', 25, true)], recurring: { active: true, id: 'h' } }

   it('the next round keeps the subtasks without their ticks', () => {
      expect(nextOccurrence(habit)).toMatchObject({ time: 25, ownTime: 40, subtasks: [{ label: 'warm up', done: false }] })
   })

   it('without carried notes it goes back to its own time', () => {
      const next = nextOccurrence({ ...habit, recurring: { ...habit.recurring, carryNotes: false } })
      expect(next.subtasks).toBeUndefined()
      expect(next.time).toBe(40)
   })
})
