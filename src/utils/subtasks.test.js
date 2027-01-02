import { describe, it, expect } from 'vitest'
import { GENERAL, applySubtasks, countCheckboxes, extractCheckboxes, generalToSubtask, isTimeSynced, minutesOpen, parseSubtask, setPlannedTime, setSubtaskTracked, setTimeSync, subtaskAfter, subtaskToStart, takeCheckboxLine, timeSections, trackSubtask, withEmptyBox, withoutEmptyBoxes, withSyncedTime } from './subtasks'
import { minutesWithoutDay } from './dayPlan'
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
      const next = applySubtasks(list, 1, { update: () => subtasks, notes: '' }, true)
      expect(next[1]).toMatchObject({ subtasks, notes: '', time: 30 })
      expect(next[0].time).toBe(20)
      expect(next.slice(2)).toEqual(list.slice(2))
      expect(applySubtasks(list, 4, { update: () => subtasks }, true)[0]).toBe(list[0])
   })

   it('timer seconds land on the running subtask, for synching copies too', () => {
      const subtasks = [sub('a'), sub('b')]
      const running = list.map(t => t.id <= 2 ? { ...t, subtasks, ...(t.id === 1 ? { runningSubtaskId: 'b' } : {}) } : t)
      const next = trackSubtask(running, 1, 90)
      expect(next[0].subtasks.map(s => s.trackedTime)).toEqual([undefined, 90])
      expect(next[1].subtasks).toBe(next[0].subtasks)
      expect(trackSubtask(list, 1, 90)).toBe(list)
   })
})

describe('which subtask the timer runs on', () => {
   const list = [sub('a', 5, true), sub('b'), sub('c')]

   it('play takes the last one, else the first open one', () => {
      expect(subtaskToStart({ subtasks: list, runningSubtaskId: 'c' }, true)).toBe('c')
      expect(subtaskToStart({ subtasks: list, runningSubtaskId: 'a' }, true)).toBe('b')
      expect(subtaskToStart({ subtasks: list, runningSubtaskId: 'c' }, false)).toBeNull()
      expect(subtaskToStart({ subtasks: [list[0]] }, true)).toBeNull()
      expect(subtaskToStart({}, true)).toBeNull()
   })

   it('ticking jumps to the next open one, then back up, then to the task', () => {
      expect(subtaskAfter(list, 'b')).toBe('c')
      expect(subtaskAfter(list, 'c')).toBe('b')
      expect(subtaskAfter([list[0], list[1]], 'b')).toBeNull()
   })
})

describe('timeSections', () => {
   const parts = (task, running) => timeSections(task, running).map(s => [s.id, s.seconds, !!s.estimated])

   it('splits the time by subtask, the rest is general', () => {
      const subtasks = [{ ...sub('a'), trackedTime: 60 }, sub('b'), sub('c', 10, true)]
      expect(parts({ trackedTime: 60, subtasks, runningSubtaskId: 'b' }, 30))
         .toEqual([['a', 60, false], ['b', 30, false], ['c', 600, true]])
      expect(parts({ trackedTime: 150, subtasks: subtasks.slice(0, 2) })).toEqual([['a', 60, false], [GENERAL, 90, false]])
      // under a minute it's not worth a line
      expect(parts({ trackedTime: 69, subtasks: subtasks.slice(0, 2) })).toEqual([['a', 60, false]])
   })

   it('time typed by hand comes out of the general time first, the rest counts for the task and today', () => {
      const now = new Date(2026, 11, 23, 12).getTime()
      const list = [{ id: 1, label: 'A', list: ACTIVE, trackedTime: 2400, subtasks: [{ ...sub('a'), trackedTime: 60 }, sub('b')] }]
      const [covered] = setSubtaskTracked(list, 1, 'b', 600, now, 4)
      expect(covered).toMatchObject({ trackedTime: 2400, subtasks: [{ trackedTime: 60 }, { trackedTime: 600 }] })
      expect(covered.trackedByDay).toBeUndefined()
      // 2340 were left for b, 60 more are new
      const [more] = setSubtaskTracked([covered], 1, 'b', 2400, now, 4)
      expect(more).toMatchObject({ trackedTime: 2460, trackedByDay: { 'Wed Dec 23 2026': 60 } })
      // less goes back to general, the task keeps its time
      const [less] = setSubtaskTracked([more], 1, 'b', 0, now, 4)
      expect(less).toMatchObject({ trackedTime: 2460, trackedByDay: { 'Wed Dec 23 2026': 60 } })
      // seconds still in a general timer are part of the pot, those of a running subtask aren't
      expect(setSubtaskTracked([{ ...list[0], trackedTime: 60 }], 1, 'b', 90, now, 4, 90)[0].trackedTime).toBe(60)
      expect(setSubtaskTracked([{ ...list[0], trackedTime: 60, runningSubtaskId: 'a' }], 1, 'b', 90, now, 4, 90)[0].trackedTime).toBe(150)
   })

   it('general time becomes a ticked subtask "other", a second time adds to it', () => {
      const [first] = generalToSubtask([{ id: 1, label: 'A', list: ACTIVE, time: 20, trackedTime: 600, subtasks: [sub('a', 20)] }], 1)
      expect(first).toMatchObject({ time: 20, trackedTime: 600, subtasks: [{ label: 'a' }, { label: 'other', time: null, done: true, trackedTime: 600 }] })
      const [second] = generalToSubtask([{ ...first, trackedTime: 900 }], 1)
      expect(second.subtasks).toHaveLength(2)
      expect(second.subtasks[1].trackedTime).toBe(900)
      expect(generalToSubtask([second], 1)[0]).toBe(second)
   })

   it('a subtask ticked without the timer comes off what is left', () => {
      const task = { time: 20, list: ACTIVE, subtasks: [sub('a', 10, true), sub('b', 10)] }
      expect(minutesOpen(task)).toBe(10)
      expect(minutesWithoutDay(task)).toBe(10)
   })

   it('general time already covers ticked subtasks, nothing counts twice', () => {
      expect(parts({ trackedTime: 900, subtasks: [sub('a', 10, true), sub('b', 10, true)] }))
         .toEqual([['b', 300, true], [GENERAL, 900, false]])
   })

   it('never shows more than the task itself has', () => {
      expect(parts({ trackedTime: 60, subtasks: [{ ...sub('a'), trackedTime: 120 }] })).toEqual([['a', 60, false]])
      expect(parts({})).toEqual([])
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
