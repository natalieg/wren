import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { renderHook, act, render, cleanup, fireEvent, screen } from '@testing-library/react'
import useTasks from '../hooks/useTasks'
import HistoryProvider from '../context/HistoryProvider'
import TaskContextMenu from '../components/tasks/TaskContextMenu'
import PostponedBadge from '../components/tasks/PostponedBadge'
import SettingsContext from '../context/SettingsContext'
import { ACTIVE, BACKLOG, DONE, PAUSED } from './constants'
import { withActivationDate } from './nextUpLimit'
import { nextOccurrence, setHabitRhythm, sortHabits } from './recurring'
import { addDays, logicalDayKey } from './rollover'

// "Reset counter" in the habits settings
const habit = (extra = {}) => ({ id: 'a', label: 'Ballet', time: 20, list: ACTIVE, postponed: 3,
   recurring: { active: true, id: 'h', rhythm: { type: 'daily' }, postponedTotal: 5 }, ...extra })
const set = (settings) => localStorage.setItem('settings', JSON.stringify(settings))
const today = () => logicalDayKey(new Date(), 4)

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe('reset on done', () => {
   it('the next round starts at 0, switched off it keeps counting', () => {
      expect(nextOccurrence(habit()).postponed).toBeUndefined()
      set({ postponedResetOnDone: false })
      expect(nextOccurrence(habit()).postponed).toBe(3)
   })

   const tickPast = (...daysAgo) => {
      localStorage.setItem('tasks', JSON.stringify([habit()]))
      const { result } = renderHook(() => useTasks(), { wrapper: HistoryProvider })
      const counts = daysAgo.map(n => {
         act(() => result.current.taskActions.toggleHabitDay('h', addDays(today(), -n)))
         return result.current.taskList[0].postponed
      })
      return counts
   }

   it('a past day resets too, unticking brings the count back', () => {
      expect(tickPast(1, 1)).toEqual([undefined, 3])
   })

   it('a past day leaves the count alone when switched off', () => {
      set({ postponedResetOnDone: false })
      expect(tickPast(1, 1)).toEqual([3, 3])
   })
})

describe('badge of a finished habit', () => {
   const badge = (postponedResetOnDone, extra) => {
      cleanup()
      render(<SettingsContext.Provider value={{ settings: { postponedResetOnDone } }}>
         <PostponedBadge task={habit({ list: DONE, ...extra })} /></SettingsContext.Provider>)
      return screen.queryByText('3×')
   }
   it('stays paler while the count goes on, else it goes', () => {
      expect(badge(false).className).toContain('opacity-50')
      expect(badge(true)).toBeNull()
      // plain tasks have no next round
      expect(badge(false, { recurring: undefined })).toBeNull()
   })
})

it('sorts habits: open, not due, done, put off today', () => {
   const list = [
      habit({ id: 'put off', list: BACKLOG, postponedOn: today() }), habit({ id: 'done', list: DONE }),
      habit({ id: 'not due', list: BACKLOG, postponedOn: '2020-01-01' }), habit({ id: 'paused', list: PAUSED }), habit({ id: 'open' }),
   ]
   expect(sortHabits(list.map(task => ({ task })), today()).map(h => h.task.id)).toEqual(['open', 'not due', 'done', 'put off'])
})

describe('reset on replan', () => {
   const replanned = () => [
      setHabitRhythm([habit()], 'h', { type: 'everyN', n: 3 }, today())[0].postponed,
      withActivationDate([habit({ list: BACKLOG })], 'a', '2999-01-01')[0].postponed,
   ]
   it('a new rhythm or day starts at 0, switched off it keeps counting', () => {
      expect(replanned()).toEqual([undefined, undefined])
      set({ postponedResetOnReplan: false })
      expect(replanned()).toEqual([3, 3])
   })
})

describe('reset manually', () => {
   const openMenu = (task) => {
      const resetHabitPostponed = vi.fn()
      render(<><p data-task-id={task.id} data-task-context='tasks'>row</p>
         <TaskContextMenu taskList={[task]} actions={{ resetHabitPostponed }} /></>)
      fireEvent.contextMenu(screen.getByText('row'))
      return resetHabitPostponed
   }

   it('the menu entry is only there when switched on', () => {
      openMenu(habit())
      expect(screen.queryByText('Reset postponed counter')).toBeNull()
      cleanup()
      set({ postponedResetManually: true })
      const reset = openMenu(habit())
      fireEvent.click(screen.getByText('Reset postponed counter'))
      expect(reset).toHaveBeenCalledWith('h')
   })

   it('sets the counter to 0, the lifetime number stays', () => {
      localStorage.setItem('tasks', JSON.stringify([habit()]))
      const { result } = renderHook(() => useTasks(), { wrapper: HistoryProvider })
      act(() => result.current.taskActions.resetHabitPostponed('h'))
      expect(result.current.taskList[0].postponed).toBeUndefined()
      expect(result.current.taskList[0].recurring.postponedTotal).toBe(5)
   })
})
