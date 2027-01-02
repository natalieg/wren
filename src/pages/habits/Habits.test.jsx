import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, cleanup, fireEvent, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Habits from './Habits'
import TasksContext from '../../context/TasksContext'
import HistoryProvider from '../../context/HistoryProvider'
import { ACTIVE, BACKLOG, NEXTWEEK, PAUSED, RETIRED } from '../../utils/constants'

afterEach(cleanup)

const habit = (id, list, extra = {}) =>
   ({ id, label: id, time: 10, list, recurring: { active: true, id: `h-${id}`, count: 1, ...extra } })

function open(taskList) {
   const taskActions = { resumeHabit: vi.fn(), setEditingTaskId: vi.fn(), handleAddHabit: vi.fn() }
   render(<MemoryRouter><HistoryProvider>
      <TasksContext.Provider value={{ taskList, taskActions }}><Habits /></TasksContext.Provider>
   </HistoryProvider></MemoryRouter>)
   return taskActions
}

describe('Habits', () => {
   it('a habit waiting for its day is not paused', () => {
      open([habit('Yoga', ACTIVE), { ...habit('Read', BACKLOG), backlog: { bucket: NEXTWEEK, activationDate: '2026-12-28' } }])
      expect(screen.getByText('Read')).toBeTruthy()
      expect(screen.queryByText(/Paused/)).toBeNull()
   })

   it('leaves a gap below the habits still open today, only when there is something on both sides', () => {
      const waiting = { ...habit('Read', BACKLOG), backlog: { bucket: NEXTWEEK, activationDate: '2026-12-28' } }
      open([waiting, habit('Yoga', ACTIVE)])
      const gap = screen.getByTestId('habit-gap')
      expect(gap.previousSibling.textContent).toContain('Yoga')
      expect(gap.nextSibling.textContent).toContain('Read')
      cleanup()
      open([habit('Yoga', ACTIVE)])
      expect(screen.queryByTestId('habit-gap')).toBeNull()
   })

   it('shows on how many days a habit was postponed, from the 2nd on', () => {
      open([{ ...habit('Yoga', ACTIVE), postponed: 3 }, { ...habit('Read', ACTIVE), postponed: 1 }])
      expect(screen.getByText('3×').dataset.tip).toBe('Postponed on 3 days')
      expect(screen.queryByText('1×')).toBeNull()
   })

   it('adds a habit with name, time and rhythm', () => {
      const actions = open([])
      expect(screen.queryByPlaceholderText('Name of the habit...')).toBeNull()
      fireEvent.click(screen.getByText('+ New habit'))
      const name = screen.getByPlaceholderText('Name of the habit...')
      fireEvent.change(name, { target: { value: 'Yoga' } })
      fireEvent.click(screen.getByText('every x days'))
      fireEvent.click(screen.getByText('Add habit'))
      expect(actions.handleAddHabit).toHaveBeenCalledWith('Yoga', 20, { type: 'everyN', n: 2 })
      expect(name.value).toBe('')
      fireEvent.keyDown(name, { key: 'Escape' })
      expect(screen.queryByPlaceholderText('Name of the habit...')).toBeNull()
   })

   it('rows carry what the right click menu needs', () => {
      open([habit('Yoga', ACTIVE), habit('Read', PAUSED)])
      const rowOf = (label) => screen.getByText(label).closest('[data-task-context="tasks"]')?.dataset.taskId
      expect([rowOf('Yoga'), rowOf('Read')]).toEqual(['Yoga', 'Read'])
   })

   it('retired habits have their own section', () => {
      const actions = open([habit('Yoga', ACTIVE), habit('Read', RETIRED, { pauses: [{ from: '2026-12-09' }] })])
      expect(screen.queryByText(/Paused/)).toBeNull()
      expect(screen.getByText(/Retired \(1\)/)).toBeTruthy()
      expect(screen.getByText(/retired since We 09\.12\./)).toBeTruthy()
      fireEvent.click(screen.getByText('Bring back'))
      expect(actions.resumeHabit).toHaveBeenCalledWith('h-Read')
   })

   it('resumes by habit id without opening the edit modal', () => {
      const actions = open([habit('Yoga', ACTIVE), habit('Read', PAUSED, { pauses: [{ from: '2026-12-09' }] })])
      expect(screen.getByText(/Paused \(1\)/)).toBeTruthy()
      expect(screen.getByText(/paused since We 09\.12\./)).toBeTruthy()
      fireEvent.click(screen.getByText('Resume'))
      expect(actions.resumeHabit).toHaveBeenCalledWith('h-Read')
      expect(actions.setEditingTaskId).not.toHaveBeenCalled()
   })
})
