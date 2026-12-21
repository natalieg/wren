import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, cleanup, fireEvent, screen } from '@testing-library/react'
import Trello from './Trello'
import { saveCredentials } from '../../utils/trello'

const lists = [{ id: 'l1', name: 'Ideas', cards: [{ id: 'c1', name: 'Card', shortUrl: '#' }] }]

const isOpen = () => screen.getByText('Card').closest('.grid').style.gridTemplateRows === '1fr'
const toggle = () => fireEvent.click(screen.getByText('Ideas').parentElement.querySelector('.cursor-pointer'))

describe('Trello — folded lists', () => {
   beforeEach(() => {
      localStorage.clear()
      saveCredentials({ token: 't', boardId: 'b' })
      vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => lists })))
   })
   afterEach(() => {
      cleanup()
      vi.unstubAllGlobals()
   })

   it('starts open and remembers a folded list', async () => {
      const { unmount } = render(<Trello />)
      await screen.findByText('Card')
      expect(isOpen()).toBe(true)
      toggle()
      expect(isOpen()).toBe(false)

      unmount()
      render(<Trello />)
      await screen.findByText('Card')
      expect(isOpen()).toBe(false)
   })

   it('opens every list on "Aktualisieren"', async () => {
      render(<Trello />)
      await screen.findByText('Card')
      toggle()
      fireEvent.click(screen.getByText('Aktualisieren'))
      await screen.findByText('Card')
      expect(isOpen()).toBe(true)
   })
})
