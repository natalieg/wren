import { it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from '../App'
import { ACTIVE, BACKLOG, NEXTUP } from '../utils/constants'

beforeEach(() => localStorage.clear())

it('leaves blocks-only projects out of the list and the open time, with a hint', () => {
   const waiting = (id, label, project) => ({ id, label, time: 10, project, list: BACKLOG, backlog: { bucket: NEXTUP, activationDate: null } })
   localStorage.setItem('startedAt', new Date().toISOString())
   localStorage.setItem('projects', JSON.stringify([{ id: 'p1', name: 'Shop', blocksOnly: true }, { id: 'p2', name: 'Garden' }]))
   localStorage.setItem('tasks', JSON.stringify([
      { id: 1, label: 'open shop task', time: 400, list: ACTIVE, project: 'p1' },
      { id: 2, label: 'open garden task', time: 30, list: ACTIVE, project: 'p2' },
      waiting(3, 'hidden task', 'p1'), waiting(4, 'shown task', 'p2'),
   ]))
   render(<MemoryRouter initialEntries={['/backlog']}><App /></MemoryRouter>)

   expect(screen.getByText('1 still open today · 30m')).toBeTruthy()
   expect(screen.getByText('shown task')).toBeTruthy()
   expect(screen.queryByText('hidden task')).toBeNull()
   expect(screen.getByText('▦ 1 project not shown').dataset.tip).toContain('Shop')
})
