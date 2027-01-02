import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import TaskEditModalBody from './TaskEditModalBody'
import ProjectsContext from '../../context/ProjectsContext'
import { BLOCK } from '../../utils/blocks'
import { ACTIVE, BACKLOG, DONE, NEXTUP, NEXTWEEK, PAUSED, RETIRED, SOMEDAY } from '../../utils/constants'
import { addDays, logicalDayKey, logicalDayString } from '../../utils/rollover'

afterEach(cleanup)

const habit = { active: true, id: 'h', count: 3 }

// item: the setting on the right to open first
function open(extra = {}, { item, ...props } = {}) {
   const names = ['handleFieldChange', 'toggleDone', 'toggleNoteSynch', 'toggleHabitNotes', 'startTracking', 'stopTracking',
      'changeHabitRhythm', 'pauseHabit', 'retireHabit', 'resumeHabit', 'handleCopyTask', 'onDelete', 'deleteHabit', 'moveTaskToList',
      'setActivationDate', 'setPauseUntil', 'changeSubtasks', 'setSubtaskTimeSync', 'doneForToday', 'moveGeneralToSubtask', 'setSubtaskTime']
   const actions = Object.fromEntries(names.map(name => [name, vi.fn()]))
   const closeModal = vi.fn()
   const addProject = vi.fn(() => 'new')
   render(<ProjectsContext.Provider value={{ projects: [{ id: 'p1', name: 'Wren' }], addProject }}>
      <TaskEditModalBody task={{ id: 1, label: 'A', time: 10, list: ACTIVE, ...extra }} taskActions={actions} closeModal={closeModal} {...props} />
   </ProjectsContext.Provider>)
   if (item) fireEvent.click(screen.getByLabelText(new RegExp(`^${item}:`)))
   return { actions, closeModal, addProject, click: (text) => fireEvent.click(screen.getByText(text)) }
}

const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

describe('TaskEditModalBody', () => {
   it('sets, clears and creates a project', () => {
      const first = open({}, { item: 'Project' })
      first.click('Wren')
      expect(first.actions.handleFieldChange).toHaveBeenCalledWith(1, 'project', 'p1')
      cleanup()
      const second = open({ project: 'p1' }, { item: 'Project' })
      fireEvent.click(screen.getAllByText('Wren').at(-1))
      expect(second.actions.handleFieldChange).toHaveBeenCalledWith(1, 'project', undefined)
      cleanup()
      const third = open({}, { item: 'Project' })
      third.click('+ create new project')
      type('Project name', 'Garden')
      fireEvent.keyDown(screen.getByLabelText('Project name'), { key: 'Enter' })
      expect(third.addProject).toHaveBeenCalledWith('Garden')
      expect(third.actions.handleFieldChange).toHaveBeenCalledWith(1, 'project', 'new')
   })

   it('a plain task can be duplicated and deleted, without habit options', () => {
      const { actions, click, closeModal } = open()
      expect(screen.getByText('once')).toBeTruthy()
      expect(screen.queryByText('Pause habit')).toBeNull()
      click('Duplicate')
      click('Delete')
      expect(actions.handleCopyTask).toHaveBeenCalledWith(1)
      expect(actions.onDelete).toHaveBeenCalledWith(1)
      expect(closeModal).toHaveBeenCalledTimes(2)
   })

   it('a habit has rhythm and pause, deleting asks first', () => {
      const { actions, click } = open({ recurring: habit }, { item: 'Repeat' })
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
      expect(screen.queryByText('Today')).toBeNull()
      expect(screen.queryByText('Start')).toBeNull()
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
      expect(screen.queryByLabelText(/^When:/)).toBeNull()
      click('Bring back')
      expect(actions.resumeHabit).toHaveBeenCalledWith('h')
   })

   it('plans a backlog task and ends a pause with the same field', () => {
      const { actions } = open({ list: BACKLOG, backlog: { bucket: SOMEDAY } }, { item: 'When' })
      type('Date', '0002-03-01') // half-typed year
      expect(actions.setActivationDate).not.toHaveBeenCalled()
      type('Date', '2999-03-01')
      expect(actions.setActivationDate).toHaveBeenCalledWith(1, '2999-03-01')
      cleanup()
      const paused = open({ list: PAUSED, recurring: { ...habit, pauses: [{ from: '2026-12-01', until: '2999-01-01' }] } }, { item: 'When' })
      expect(screen.getByLabelText('Back on').value).toBe('2999-01-01')
      type('Back on', '2999-02-01')
      expect(paused.actions.setPauseUntil).toHaveBeenCalledWith('h', '2999-02-01')
      fireEvent.click(screen.getByLabelText('Remove date'))
      expect(paused.actions.setPauseUntil).toHaveBeenLastCalledWith('h', null)
   })

   it('shows the estimated day as a suggestion and saves it only on click', () => {
      const { actions, click } = open({ list: BACKLOG, backlog: { bucket: NEXTWEEK, softDate: '2999-01-05' } }, { item: 'When' })
      const field = screen.getByLabelText('Date')
      expect(field.value).toBe('2999-01-05')
      expect(field.className).toContain('input-estimate')
      fireEvent.blur(field)
      expect(actions.setActivationDate).not.toHaveBeenCalled()
      click('make it fixed')
      expect(actions.setActivationDate).toHaveBeenCalledWith(1, '2999-01-05')
   })

   it('a later day takes a task off the day list', () => {
      const { actions } = open({}, { item: 'When' })
      type('Date', '2999-03-01')
      expect(actions.moveTaskToList).toHaveBeenCalledWith(1, BACKLOG, { bucket: NEXTUP })
      expect(actions.setActivationDate).toHaveBeenCalledWith(1, '2999-03-01')
   })

   it('"once" ends the recurrence, a rhythm brings it back with its old id and count', () => {
      const first = open({ recurring: habit }, { item: 'Repeat' })
      first.click('once')
      expect(first.actions.handleFieldChange).toHaveBeenCalledWith(1, 'recurring', { ...habit, active: false })
      cleanup()
      const { actions, click } = open({ recurring: { ...habit, active: false } }, { item: 'Repeat' })
      click('daily')
      expect(actions.handleFieldChange).toHaveBeenCalledWith(1, 'recurring',
         expect.objectContaining({ active: true, id: 'h', count: 3, rhythm: { type: 'daily' } }))
   })

   it('moves between today and the backlog buckets', () => {
      const first = open({}, { item: 'When' })
      first.click('Next Week')
      expect(first.actions.moveTaskToList).toHaveBeenCalledWith(1, BACKLOG, { bucket: NEXTWEEK })
      cleanup()
      const { actions, click } = open({ list: BACKLOG, backlog: { bucket: NEXTWEEK, activationDate: null } }, { item: 'When' })
      click('Someday')
      expect(actions.handleFieldChange).toHaveBeenCalledWith(1, BACKLOG, { bucket: SOMEDAY, activationDate: null })
      click('Today')
      expect(actions.moveTaskToList).toHaveBeenCalledWith(1, ACTIVE)
   })

   it('a finished task has nothing to start or to move', () => {
      open({ list: DONE })
      expect(screen.queryByLabelText(/^When:/)).toBeNull()
      expect(screen.queryByText('Start')).toBeNull()
   })

   it('a block has no project, subtasks or checkbox button', () => {
      open({ kind: BLOCK, notes: '[] a' })
      expect(screen.queryByLabelText(/^Project:/)).toBeNull()
      expect(screen.queryByText('+ add a subtask')).toBeNull()
      expect(screen.queryByText(/checkbox/)).toBeNull()
   })
})

describe('subtasks in the edit modal', () => {
   const sub = { id: 's1', label: 'refs', time: 15, done: false }
   const lastChange = (actions) => actions.changeSubtasks.mock.lastCall[1]
   const result = (actions, list = []) => lastChange(actions).update(list)

   it('"+ add a subtask" puts an empty box into the notes and the cursor behind it', async () => {
      const { actions, click } = open({ notes: 'a' })
      click('+ add a subtask')
      expect(actions.handleFieldChange).toHaveBeenCalledWith(1, 'notes', 'a\n🟦 ')
      await waitFor(() => expect(document.activeElement).toBe(screen.getByPlaceholderText('Notes')))
   })

   it('an empty box goes away when leaving the notes', () => {
      const { actions } = open({ notes: 'a\n🟦 ' })
      fireEvent.blur(screen.getByPlaceholderText('Notes'))
      expect(actions.handleFieldChange).toHaveBeenCalledWith(1, 'notes', 'a')
   })

   it('ticks and removes', () => {
      const { actions } = open({ subtasks: [sub] })
      fireEvent.click(screen.getByLabelText('refs'))
      expect(result(actions, [sub])).toEqual([{ ...sub, done: true }])
      fireEvent.click(screen.getByLabelText('Remove refs'))
      expect(result(actions, [sub])).toEqual([])
   })

   it('ticking the running one goes on with the next, time without a subtask is general', () => {
      const { actions } = open({ subtasks: [sub, { id: 's2', label: 'sketch', done: false }], runningSubtaskId: 's1', trackedTime: 90 },
         { isRunning: true, trackedSeconds: 5 })
      expect(screen.getByText('general').textContent).toContain('1:30')
      fireEvent.click(screen.getByLabelText('refs'))
      expect(actions.startTracking).toHaveBeenCalledWith(1, 's2')
   })

   it('general shows live what is left while a subtask time is typed, saved only when leaving the field', () => {
      const { actions } = open({ subtasks: [sub], trackedTime: 600 })
      const general = () => screen.getByText('general').textContent
      fireEvent.click(screen.getByLabelText('Edit tracked time for refs'))
      const field = screen.getByLabelText('Tracked time for refs')
      fireEvent.change(field, { target: { value: '4' } })
      expect(general()).toContain('6:00')
      fireEvent.keyDown(field, { key: 'ArrowUp' })
      expect(general()).toContain('5:00')
      // all used up or more: the row stays while typing
      fireEvent.change(field, { target: { value: '12' } })
      expect(general()).toContain('0:00')
      expect(actions.setSubtaskTime).not.toHaveBeenCalled()
      fireEvent.blur(field)
      expect(actions.setSubtaskTime).toHaveBeenCalledWith(1, 's1', 720)
   })

   it('a click on the general time puts it on its own subtask', () => {
      const { actions, click } = open({ subtasks: [sub], trackedTime: 600 })
      click('→ other')
      expect(actions.moveGeneralToSubtask).toHaveBeenCalledWith(1)
   })

   it('shows how old the task is', () => {
      open({ createdAt: new Date().toISOString() })
      expect(screen.getByText(/^Added .* · today$/)).toBeTruthy()
   })

   it('starts and pauses, ticking the last one keeps the task running', () => {
      const first = open({ subtasks: [sub] })
      fireEvent.click(screen.getByLabelText('Start refs'))
      expect(first.actions.startTracking).toHaveBeenCalledWith(1, 's1')
      cleanup()
      const { actions } = open({ subtasks: [{ ...sub, trackedTime: 60 }], runningSubtaskId: 's1' }, { isRunning: true, trackedSeconds: 5 })
      expect(screen.getByText('on: refs')).toBeTruthy()
      expect(screen.getByText('1:05 ▴')).toBeTruthy()
      fireEvent.click(screen.getByLabelText('refs'))
      expect(actions.startTracking).toHaveBeenCalledWith(1, null)
      fireEvent.click(screen.getByLabelText('Pause refs'))
      expect(actions.stopTracking).toHaveBeenCalled()
   })

   it('Enter on a [] line in the notes makes a subtask instead of closing', () => {
      const { actions, closeModal } = open({ notes: 'bird left\n🟦 sketch 30m' })
      const notes = screen.getByPlaceholderText('Notes')
      notes.setSelectionRange(notes.value.length, notes.value.length)
      fireEvent.keyDown(notes, { key: 'Enter' })
      expect(result(actions)).toMatchObject([{ label: 'sketch', time: 30 }])
      expect(lastChange(actions).notes).toBe('bird left\n🟦 ')
      expect(closeModal).not.toHaveBeenCalled()
   })

   it('turns old checkboxes into subtasks with one click', () => {
      const { actions, click } = open({ notes: '🟦 a\n✅ b\nrest' })
      click('Turn 2 checkboxes into subtasks')
      expect(result(actions)).toMatchObject([{ label: 'a', done: false }, { label: 'b', done: true }])
      expect(lastChange(actions).notes).toBe('rest')
   })

   it('the time sync is on by default and can be switched off', () => {
      const { actions } = open({ subtasks: [sub] })
      fireEvent.click(screen.getByLabelText(/^Sync time with subtasks/))
      expect(actions.setSubtaskTimeSync).toHaveBeenCalledWith(1, false)
   })
})

describe('Enter', () => {
   it('never closes the modal: leaves the title or a time field, makes a new line in the notes', () => {
      const { closeModal } = open({ notes: 'a' })
      for (const field of [screen.getByPlaceholderText('Task description'), screen.getByLabelText('Planned')]) {
         field.focus()
         fireEvent.keyDown(field, { key: 'Enter' })
         expect(document.activeElement).toBe(document.body)
      }
      // true = the browser may add the line
      expect(fireEvent.keyDown(screen.getByPlaceholderText('Notes'), { key: 'Enter' })).toBe(true)
      expect(closeModal).not.toHaveBeenCalled()
   })
})

describe('tracked and planned time', () => {
   it('both are editable right away, tracked first', () => {
      const { actions } = open({ trackedTime: 300 })
      const [tracked, planned] = screen.getAllByRole('spinbutton')
      expect([tracked.value, planned.value]).toEqual(['5', '10'])
      type('Tracked', '7')
      expect(actions.handleFieldChange).toHaveBeenCalledWith(1, 'trackedTime', 420)
      type('Planned', '30')
      expect(actions.handleFieldChange).toHaveBeenCalledWith(1, 'time', 30)
   })

   it('tracked is read-only while the timer runs', () => {
      open({ trackedTime: 300 }, { isRunning: true, trackedSeconds: 5 })
      expect(screen.getByText('5:05')).toBeTruthy()
      expect(screen.getAllByRole('spinbutton')).toHaveLength(1)
   })
})

describe('day plan', () => {
   const dayAfterTomorrow = addDays(logicalDayKey(new Date(), 4), 2)
   const rows = () => screen.queryAllByLabelText(/^More on /).length

   it('hides the days without a part once everything is planned, and brings them back', () => {
      const { click } = open({ dayPlan: { [dayAfterTomorrow]: 10 } }, { focusMode: true })
      expect(rows()).toBe(5)
      click('Hide other days')
      expect(rows()).toBe(1)
      click('+ pick days')
      expect(rows()).toBe(5)
   })

   it('offers no hiding while time is left to plan', () => {
      open({ dayPlan: { [dayAfterTomorrow]: 5 } }, { focusMode: true })
      expect(screen.queryByText('Hide other days')).toBeNull()
   })
})

describe('done for today', () => {
   const workedToday = { trackedTime: 600, trackedByDay: { [logicalDayString(new Date(), 4)]: 600 } }

   it('only shows once the task was worked on today', () => {
      open()
      expect(screen.queryByLabelText('Done for today')).toBeNull()
      cleanup()
      const { actions } = open(workedToday)
      fireEvent.click(screen.getByLabelText('Done for today'))
      expect(actions.doneForToday).toHaveBeenCalledWith(1)
      cleanup()
      open({ ...workedToday, recurring: habit })
      expect(screen.queryByLabelText('Done for today')).toBeNull()
   })

   it('also shows when a subtask was only ticked, without the timer', () => {
      const subtasks = [{ id: 'a', label: 'a', time: 5, done: true }, { id: 'b', label: 'b', time: 5, done: false }]
      open({ subtasks })
      expect(screen.getByLabelText('Done for today')).toBeTruthy()
   })

   it('says where the task waits and can be undone', () => {
      const { actions, click } = open({ list: BACKLOG, backlog: { bucket: NEXTUP, restDay: logicalDayKey(new Date(), 4) } })
      expect(screen.getByText('Waits at the top of Next Up')).toBeTruthy()
      expect(screen.getByText('Keep going')).toBeTruthy()
      click('Undo')
      expect(actions.moveTaskToList).toHaveBeenCalledWith(1, ACTIVE)
   })
})

describe('note sync', () => {
   it('only shows for tasks with copies', () => {
      open()
      expect(screen.queryByLabelText('Sync with copies')).toBeNull()
      cleanup()
      const { actions } = open({}, { hasCopies: true })
      fireEvent.click(screen.getByLabelText('Sync with copies'))
      expect(actions.toggleNoteSynch).toHaveBeenCalledWith(1)
   })
})
