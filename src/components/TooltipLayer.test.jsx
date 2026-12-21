import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, cleanup, fireEvent, screen, act } from '@testing-library/react'
import { useState } from 'react'
import TooltipLayer from './TooltipLayer'

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => {
   cleanup()
   vi.useRealTimers()
})

function Page() {
   const [top, setTop] = useState(false)
   const [gone, setGone] = useState(false)
   return <>
      <button data-tip={top ? 'To top' : 'To bottom'} data-key='C' onClick={() => setTop(!top)}><i>arrow</i></button>
      {!gone && <button data-tip='Delete' onClick={(e) => { e.stopPropagation(); setGone(true) }}>x</button>}
      <p>plain</p>
      <TooltipLayer />
   </>
}
const tip = () => screen.queryByRole('tooltip')?.textContent
const wait = (ms) => act(() => vi.advanceTimersByTime(ms))
const pass = (text) => fireEvent.pointerOver(screen.getByText(text))
const over = (text) => { pass(text); wait(300) }

describe('TooltipLayer', () => {
   it('shows text and key, also from an element inside, and hides elsewhere', () => {
      render(<Page />)
      over('arrow')
      expect(tip()).toBe('To bottomC')
      over('plain')
      expect(tip()).toBeUndefined()
   })

   it('updates after a click and goes away with its button', () => {
      render(<Page />)
      over('arrow')
      fireEvent.click(screen.getByText('arrow'))
      wait(0)
      expect(tip()).toBe('To topC')

      over('x')
      expect(tip()).toBe('Delete')
      fireEvent.click(screen.getByText('x'))
      wait(0)
      expect(tip()).toBeUndefined()
   })

   it('hides on a key press, a shortcut may move the row away', () => {
      render(<Page />)
      over('arrow')
      fireEvent.keyDown(document.body, { key: 'c' })
      expect(tip()).toBeUndefined()
   })

   it('shows nothing when the mouse only passes over', () => {
      render(<Page />)
      pass('arrow')
      wait(200)
      expect(tip()).toBeUndefined()
      pass('plain')
      wait(1000)
      expect(tip()).toBeUndefined()
   })
})
