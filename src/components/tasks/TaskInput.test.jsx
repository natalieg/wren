import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, cleanup, fireEvent, screen } from '@testing-library/react'
import TaskInput from './TaskInput'

afterEach(cleanup)

function setup() {
   const onSubmit = vi.fn()
   render(<TaskInput id='test' onSubmit={onSubmit} />)
   return {
      onSubmit,
      name: screen.getByPlaceholderText('Add a new task...'),
      time: () => screen.getByLabelText('Time'),
   }
}

describe('TaskInput — time field', () => {
   it('switches 120 min to 2 h and back without changing the time', () => {
      const { time } = setup()
      fireEvent.change(time(), { target: { value: '120' } })
      fireEvent.click(screen.getByText('min'))
      expect(time().value).toBe('2')
      fireEvent.click(screen.getByText('h'))
      expect(time().value).toBe('120')
   })

   it('keeps 20 min exact, even though 0.33 h is shown', () => {
      const { time, onSubmit } = setup()
      fireEvent.click(screen.getByText('min'))
      expect(time().value).toBe('0.33')
      fireEvent.keyDown(time(), { key: 'Enter' })
      expect(onSubmit).toHaveBeenCalledWith('', 20, { atTop: false })
   })

   it('submits typed hours as minutes and starts in min again', () => {
      const { name, time, onSubmit } = setup()
      fireEvent.click(screen.getByText('min'))
      fireEvent.change(time(), { target: { value: '1,5' } })
      fireEvent.change(name, { target: { value: 'Draw' } })
      fireEvent.keyDown(name, { key: 'Enter' })
      expect(onSubmit).toHaveBeenCalledWith('Draw', 90, { atTop: false })
      expect(screen.getByText('min')).toBeTruthy()
      expect(time().value).toBe('20')
   })

   it('steps by 1 in min and on full quarters in h', () => {
      const { time } = setup()
      const press = (key) => fireEvent.keyDown(time(), { key })
      press('ArrowUp')
      expect(time().value).toBe('21')
      fireEvent.click(screen.getByText('min'))
      press('ArrowUp')
      expect(time().value).toBe('0.5')
      press('ArrowUp')
      expect(time().value).toBe('0.75')
      press('ArrowDown')
      press('ArrowDown')
      press('ArrowDown')
      press('ArrowDown')
      expect(time().value).toBe('0')
   })

   it('can be emptied while typing, the last time comes back on leaving', () => {
      const { time } = setup()
      fireEvent.change(time(), { target: { value: '' } })
      expect(time().value).toBe('')
      fireEvent.blur(time())
      expect(time().value).toBe('20')
   })
})
