import { describe, it, expect } from 'vitest'
import { exactProject, matchProjects } from './projectMatch'

const projects = [{ id: '1', name: 'Wren' }, { id: '2', name: 'Ballet' }, { id: '3', name: 'Warren' }]
const names = (text) => matchProjects(projects, text).map(p => p.name)

describe('matchProjects', () => {
   it('shows everything for an empty field', () => {
      expect(names(' ')).toEqual(['Wren', 'Ballet', 'Warren'])
   })

   it('finds parts of a name, upper and lower case', () => {
      expect(names('BALL')).toEqual(['Ballet'])
   })

   it('forgives missing letters from three letters on, real matches first', () => {
      expect(names('wrn')).toEqual(['Wren', 'Warren'])
      expect(names('ren')).toEqual(['Wren', 'Warren'])
      expect(names('wn')).toEqual([])
   })
})

describe('exactProject', () => {
   it('ignores case and spaces, but wants the whole name', () => {
      expect(exactProject(projects, ' wren ')?.id).toBe('1')
      expect(exactProject(projects, 'wre')).toBeUndefined()
   })
})
