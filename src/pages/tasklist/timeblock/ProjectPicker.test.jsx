import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, cleanup, fireEvent, screen } from '@testing-library/react'
import BlockInput from './BlockInput'
import ProjectsContext from '../../../context/ProjectsContext'

afterEach(cleanup)

// tested through BlockInput, that's where picking a project has to end up right
function setup() {
   const onSubmit = vi.fn()
   const addProject = vi.fn(() => 'new')
   render(
      <ProjectsContext.Provider value={{ projects: [{ id: 'p1', name: 'Wren' }, { id: 'p2', name: 'Ballet' }], addProject }}>
         <BlockInput onSubmit={onSubmit} atTop={false} onAtTopChange={vi.fn()} />
      </ProjectsContext.Provider>
   )
   const field = screen.getByRole('combobox')
   return {
      onSubmit, addProject, field,
      type: (value) => fireEvent.change(field, { target: { value } }),
      press: (key) => fireEvent.keyDown(field, { key }),
      options: () => screen.queryAllByRole('option').map(o => o.textContent),
   }
}

describe('ProjectPicker', () => {
   it('opens all projects on click, Enter picks nothing yet', () => {
      const { field, options, press, onSubmit } = setup()
      fireEvent.click(field)
      expect(options()).toEqual(['Wren', 'Ballet'])
      press('Enter')
      expect(onSubmit).not.toHaveBeenCalled()
   })

   it('turns a near miss into the project, not into a topic', () => {
      const { type, press, onSubmit } = setup()
      type('wrn')
      press('Enter')
      expect(screen.getByLabelText('Remove project')).toBeTruthy()
      press('Enter')
      expect(onSubmit).toHaveBeenCalledWith('p1', 'Wren', 120, { atTop: false })
   })

   it('keeps a topic possible below the projects', () => {
      const { type, press, options, onSubmit } = setup()
      type('wrn')
      expect(options()).toHaveLength(3)
      press('ArrowDown')
      press('Enter')
      expect(screen.getByText('topic')).toBeTruthy()
      press('Enter')
      expect(onSubmit).toHaveBeenCalledWith(undefined, 'wrn', 120, { atTop: false })
   })

   it('creates a project only from the last option and uses it right away', () => {
      const { type, press, addProject, onSubmit } = setup()
      type(' Garden ')
      press('ArrowDown')
      press('Enter')
      expect(addProject).toHaveBeenCalledExactlyOnceWith('Garden')
      expect(screen.getByLabelText('Remove project')).toBeTruthy()
      press('Enter')
      expect(onSubmit).toHaveBeenCalledWith('new', 'Garden', 120, { atTop: false })
   })

   it('picks with a click and removes with Backspace', () => {
      const { field, press } = setup()
      fireEvent.click(field)
      fireEvent.click(screen.getByText('Ballet'))
      expect(screen.getByLabelText('Remove project')).toBeTruthy()
      press('Backspace')
      expect(screen.queryByLabelText('Remove project')).toBeNull()
   })

   it('takes a fully typed project name when leaving the field', () => {
      const { field, type } = setup()
      type('ballet')
      fireEvent.blur(field)
      expect(screen.getByLabelText('Remove project')).toBeTruthy()
   })
})
