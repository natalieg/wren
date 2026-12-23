import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, cleanup, fireEvent, screen } from '@testing-library/react'
import TaskEditModalBody from './TaskEditModalBody'
import ProjectsContext from '../../context/ProjectsContext'
import { BLOCK } from '../../utils/blocks'
import { ACTIVE, DONE, PAUSED } from '../../utils/constants'

afterEach(cleanup)

const habit = { active: true, id: 'h', count: 3 }

function open(extra = {}) {
   const names = ['handleFieldChange', 'toggleDone', 'toggleActive', 'toggleNoteSynch', 'toggleHabitNotes', 'startTracking', 'stopTracking',
      'changeHabitRhythm', 'pauseHabit', 'resumeHabit', 'handleCopyTask', 'onDelete', 'deleteHabit', 'moveTaskToList']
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
