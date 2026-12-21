import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, cleanup, fireEvent, screen } from '@testing-library/react'
import DayInput from './DayInput'
import ProjectsContext from '../../context/ProjectsContext'

vi.mock('./BufferChip', () => ({ default: () => null }))

afterEach(cleanup)

describe('DayInput', () => {
   it('keeps the arrow position when switching between task and block', () => {
      const onAddBlock = vi.fn()
      render(
         <ProjectsContext.Provider value={{ projects: [] }}>
            <DayInput onAddTask={vi.fn()} onAddBlock={onAddBlock} />
         </ProjectsContext.Provider>
      )
      fireEvent.click(screen.getByLabelText('Adding to bottom'))
      fireEvent.click(screen.getByLabelText('Add a time block'))
      expect(screen.getByLabelText('Adding to top')).toBeTruthy()

      const name = screen.getByPlaceholderText('Project or topic...')
      fireEvent.change(name, { target: { value: 'Drawing' } })
      // first Enter takes the topic from the dropdown, second one adds the block
      fireEvent.keyDown(name, { key: 'Enter' })
      expect(onAddBlock).not.toHaveBeenCalled()
      fireEvent.keyDown(name, { key: 'Enter' })
      expect(onAddBlock).toHaveBeenCalledWith(undefined, 'Drawing', 120, { atTop: true })

      fireEvent.click(screen.getByLabelText('Add a task'))
      expect(screen.getByLabelText('Adding to top')).toBeTruthy()
   })
})
