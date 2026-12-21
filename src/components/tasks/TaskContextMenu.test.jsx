import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, cleanup, fireEvent, screen } from '@testing-library/react'
import TaskContextMenu from './TaskContextMenu'
import { ACTIVE, BACKLOG, DONE, NEXTWEEK } from '../../utils/constants'

afterEach(cleanup)

function open(task, extra = {}) {
   const actions = {
      toggleDone: vi.fn(), toggleActive: vi.fn(), handleCopyTask: vi.fn(), onDelete: vi.fn(), moveTaskToList: vi.fn(),
      handleFieldChange: vi.fn(), pushToTop: vi.fn(), pushToBottom: vi.fn(), startTracking: vi.fn(), stopTracking: vi.fn(), ...extra,
   }
   const listMenu = vi.fn()
   const windowKeys = vi.fn()
   window.addEventListener('keydown', windowKeys)
   render(<div onContextMenu={listMenu}>
      <p data-task-id={task.id} data-task-context='tasks'>row</p>
      <TaskContextMenu taskList={[task]} actions={actions} />
   </div>)
   fireEvent.contextMenu(screen.getByText('row'))
   return { actions, listMenu, windowKeys, labels: () => screen.queryAllByRole('button').map(b => b.firstChild.textContent) }
}

const habit = { active: true, id: 'h', count: 3 }

describe('TaskContextMenu', () => {
   it('shows what works for an active task and keeps the list menu closed', () => {
      const { labels, listMenu } = open({ id: '1', label: 'A', list: ACTIVE })
      expect(labels()).toEqual(['Start tracking', 'Mark as done', 'Duplicate', 'Park in Next up', 'Move to top', 'Move to bottom', 'Delete'])
      expect(listMenu).not.toHaveBeenCalled()
   })

   it('offers only the other buckets in the backlog', () => {
      const { labels } = open({ id: '1', label: 'A', list: BACKLOG, backlog: { bucket: NEXTWEEK } })
      expect(labels()).toEqual(['Start tracking', 'Mark as done', 'Move to today', 'Move to Next up', 'Move to Someday', 'Delete'])
   })

   it('keeps it short for a running task', () => {
      expect(open({ id: '1', label: 'A', list: ACTIVE }, { runningTaskId: '1' }).labels())
         .toEqual(['Mark as done', 'Duplicate', 'Park in Next up', 'Delete'])
   })

   it('knows a finished task', () => {
      expect(open({ id: '1', label: 'A', list: DONE }).labels()).toEqual(['Back to today', 'Delete'])
   })

   it('parks a habit with "Not today"', () => {
      const { actions } = open({ id: '1', label: 'A', list: ACTIVE, recurring: habit })
      fireEvent.click(screen.getByText('Not today'))
      expect(actions.toggleActive).toHaveBeenCalledWith('1')
      expect(screen.queryByText('Not today')).toBeNull()
   })

   it('asks before deleting a habit', () => {
      const { actions } = open({ id: '1', label: 'A', list: ACTIVE, recurring: habit })
      fireEvent.click(screen.getByText('Delete habit'))
      expect(actions.onDelete).not.toHaveBeenCalled()
      fireEvent.click(screen.getByText('Delete habit'))
      expect(actions.onDelete).toHaveBeenCalledWith('1')
   })

   it('takes the shown key once and does not pass it on to the hover shortcuts', () => {
      const { actions, windowKeys } = open({ id: '1', label: 'A', list: ACTIVE })
      fireEvent.keyDown(document.body, { key: 'd' })
      expect(actions.handleCopyTask).toHaveBeenCalledOnce()
      expect(windowKeys).not.toHaveBeenCalled()
      expect(screen.queryByText('Duplicate')).toBeNull()
   })
})
