import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, cleanup, fireEvent, screen } from '@testing-library/react'
import TaskEditModalBody from './TaskEditModalBody'
import ProjectsContext from '../../context/ProjectsContext'
import { BLOCK } from '../../utils/blocks'
import { ACTIVE, BACKLOG, DONE, NEXTWEEK, PAUSED, RETIRED, SOMEDAY } from '../../utils/constants'

afterEach(cleanup)

const habit = { active: true, id: 'h', count: 3 }

function open(extra = {}) {
   const names = ['handleFieldChange', 'toggleDone', 'toggleActive', 'toggleNoteSynch', 'toggleHabitNotes', 'startTracking', 'stopTracking',
      'changeHabitRhythm', 'pauseHabit', 'retireHabit', 'resumeHabit', 'handleCopyTask', 'onDelete', 'deleteHabit', 'moveTaskToList', 'setActivationDate', 'setPauseUntil']
   const actions = Object.fromEntries(names.map(name => [name, vi.fn()]))
   const closeModal = vi.fn()
   render(<ProjectsContext.Provider value={{ projects: [{ id: 'p1', name: 'Wren' }] }}>
      <TaskEditModalBody task={{ id: 1, label: 'A', time: 10, list: ACTIVE, ...extra }} taskActions={actions} closeModal={closeModal} />
   </ProjectsContext.Provider>)
   return { actions, closeModal, click: (text) => fireEvent.click(screen.getByText(text)) }
}

describe('TaskEditModalBody', () => {
   it('sets and clears the project', () => {
      const { actions } = open({ project: 'p1' })
      fireEvent.change(screen.getByLabelText('Project'), { target: { value: '' } })
      expect(actions.handleFieldChange).toHaveBeenCalledWith(1, 'project', undefined)
      cleanup()
      const second = open()
      fireEvent.change(screen.getByLabelText('Project'), { target: { value: 'p1' } })
      expect(second.actions.handleFieldChange).toHaveBeenCalledWith(1, 'project', 'p1')
   })

   it('a plain task can be duplicated and deleted, without habit options', () => {
      const { actions, click, closeModal } = open()
      expect(screen.queryByText('Rhythm')).toBeNull()
      expect(screen.queryByText('Pause habit')).toBeNull()
      click('Duplicate')
      click('Delete')
      expect(actions.handleCopyTask).toHaveBeenCalledWith(1)
      expect(actions.onDelete).toHaveBeenCalledWith(1)
      expect(closeModal).toHaveBeenCalledTimes(2)
   })

   it('a habit has rhythm and pause, deleting asks first', () => {
      const { actions, click } = open({ recurring: habit })
      click('every x days')
      expect(actions.changeHabitRhythm).toHaveBeenCalledWith('h', { type: 'everyN', n: 2 })
      click('Pause habit')
      expect(actions.pauseHabit).toHaveBeenCalledWith('h')
      click('Delete habit')
      expect(actions.deleteHabit).not.toHaveBeenCalled()
      fireEvent.click(screen.getAllByText('Delete habit').at(-1))
      expect(actions.deleteHabit).toHaveBeenCalledWith('h')
   })

   it('a paused habit can be resumed', () => {
      const { actions, click } = open({ recurring: habit, list: PAUSED })
      expect(screen.queryByText('inactive')).toBeNull()
      click('Resume habit')
      expect(actions.resumeHabit).toHaveBeenCalledWith('h')
   })

   it('a habit can be retired and brought back', () => {
      const first = open({ recurring: habit })
      first.click('Retire habit')
      expect(first.actions.retireHabit).toHaveBeenCalledWith('h')
      expect(first.closeModal).toHaveBeenCalled()
      cleanup()
      const { actions, click } = open({ recurring: habit, list: RETIRED })
      expect(screen.queryByText('Retire habit')).toBeNull()
      expect(screen.queryByLabelText('Back on')).toBeNull()
      click('Bring back')
      expect(actions.resumeHabit).toHaveBeenCalledWith('h')
   })


   it('plans a backlog task and ends a pause with the same field', () => {
      const { actions } = open({ list: BACKLOG, backlog: { bucket: SOMEDAY } })
      const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
      type('Date', '0002-03-01') // half-typed year
      expect(actions.setActivationDate).not.toHaveBeenCalled()
      type('Date', '2999-03-01')
      expect(actions.setActivationDate).toHaveBeenCalledWith(1, '2999-03-01')
      cleanup()
      const paused = open({ list: PAUSED, recurring: { ...habit, pauses: [{ from: '2026-12-01', until: '2999-01-01' }] } })
      expect(screen.getByLabelText('Back on').value).toBe('2999-01-01')
      type('Back on', '2999-02-01')
      expect(paused.actions.setPauseUntil).toHaveBeenCalledWith('h', '2999-02-01')
      fireEvent.click(screen.getByLabelText('Remove date'))
      expect(paused.actions.setPauseUntil).toHaveBeenLastCalledWith('h', null)
   })

   it('shows the estimated day as a suggestion and saves it only on click', () => {
      const { actions, click } = open({ list: BACKLOG, backlog: { bucket: NEXTWEEK, softDate: '2999-01-05' } })
      const field = screen.getByLabelText('Date')
      expect(field.value).toBe('2999-01-05')
      expect(field.className).toContain('input-estimate')
      fireEvent.blur(field)
      expect(actions.setActivationDate).not.toHaveBeenCalled()
      click('make it fixed')
      expect(actions.setActivationDate).toHaveBeenCalledWith(1, '2999-01-05')
   })

   it('has no date on the day list', () => {
      open()
      expect(screen.queryByLabelText('Date')).toBeNull()
   })

   it('switching recurring back on keeps the old rhythm and count', () => {
      const rhythm = { type: 'everyN', n: 3 }
      const { actions } = open({ recurring: { ...habit, active: false, rhythm } })
      fireEvent.click(screen.getByTitle('Toggle Recurring'))
      expect(actions.handleFieldChange).toHaveBeenCalledWith(1, 'recurring', expect.objectContaining({ active: true, id: 'h', count: 3, rhythm }))
   })

   it('a finished block has no project field', () => {
      open({ kind: BLOCK, list: DONE })
      expect(screen.queryByLabelText('Project')).toBeNull()
   })
})
