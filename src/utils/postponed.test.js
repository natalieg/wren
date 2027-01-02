import { describe, it, expect } from 'vitest'
import { postponedLevel } from './postponed'

const settings = { postponedColors: true, postponedYellow: 10, postponedRed: 20 }
const habit = (postponed) => ({ postponed, recurring: { active: true, id: 'h' } })

describe('postponedLevel', () => {
   it('goes yellow and red from the set number of days on', () => {
      expect([undefined, 9, 10, 19, 20, 40].map(n => postponedLevel(habit(n), settings)))
         .toEqual([null, null, 'yellow', 'yellow', 'red', 'red'])
   })

   it('stays plain when switched off and for normal tasks', () => {
      expect(postponedLevel(habit(20), { ...settings, postponedColors: false })).toBeNull()
      expect(postponedLevel(habit(20))).toBeNull()
      expect(postponedLevel({ postponed: 20 }, settings)).toBeNull()
   })
})
