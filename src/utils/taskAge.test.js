import { describe, it, expect } from 'vitest'
import { addedText, timeAgo, withKnownSince } from './taskAge'
import { nextOccurrence } from './recurring'

const now = new Date(2026, 11, 23, 9)
const daysAgo = (n) => new Date(2026, 11, 23 - n, 22)

describe('task age', () => {
   it('reads in the unit that fits', () => {
      const texts = [0, 1, 5, 20, 91, 800].map(n => timeAgo(daysAgo(n), now))
      expect(texts).toEqual(['today', 'yesterday', '5 days ago', '2 weeks ago', '3 months ago', '2 years ago'])
   })

   it('old tasks only say what is known, and keep saying it', () => {
      const old = withKnownSince({ id: 1 }, now)
      expect(addedText(old, now)).toBe('Added before 23.12.2026')
      expect(withKnownSince(old, new Date(2027, 1, 1))).toBe(old)
      expect(addedText(withKnownSince({ id: 1, startedAt: daysAgo(10) }, now))).toBe('Added before 13.12.2026')
      const dated = { id: 1, createdAt: daysAgo(1).toISOString() }
      expect(withKnownSince(dated, now)).toBe(dated)
      expect(addedText(dated, now)).toBe('Added 22.12.2026 · yesterday')
   })

   it('an unreadable start date does not break loading', () => {
      for (const startedAt of ['', 'abc']) expect(addedText(withKnownSince({ id: 1, startedAt }, now))).toBe('Added before 23.12.2026')
   })

   it('the next round of a habit keeps its age', () => {
      const createdAt = daysAgo(30).toISOString()
      expect(nextOccurrence({ id: 1, label: 'Yoga', createdAt, recurring: { active: true, id: 'h' } }).createdAt).toBe(createdAt)
   })
})
