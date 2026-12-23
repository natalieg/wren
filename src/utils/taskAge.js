import { formatDate } from './formatTime'

/** createdAt = when a task was added. Tasks from before 2026-12-23 never stored it,
 * they get knownSince instead: they already existed at that point. */
export function withKnownSince(task, now = new Date()) {
   if (task.createdAt || task.knownSince) return task
   const started = new Date(task.startedAt ?? now)
   // runs while loading: one unreadable date must not take the whole list down
   return { ...task, knownSince: (isNaN(started) ? now : started).toISOString() }
}

/** The part of a task that says how old it is, for its next habit round. */
export const ageOf = ({ createdAt, knownSince }) =>
   createdAt ? { createdAt } : knownSince ? { knownSince } : {}

const DAY = 24 * 60 * 60 * 1000
const startOfDay = (date) => new Date(date).setHours(0, 0, 0, 0)
const count = (n, unit) => `${n} ${unit}${n === 1 ? '' : 's'} ago`

export function timeAgo(date, now = new Date()) {
   // rounded: a day with a clock change isn't 24h long
   const days = Math.round((startOfDay(now) - startOfDay(date)) / DAY)
   if (days <= 0) return 'today'
   if (days === 1) return 'yesterday'
   if (days < 14) return count(days, 'day')
   if (days < 60) return count(Math.floor(days / 7), 'week')
   const months = fullMonths(new Date(date), now)
   return months < 12 ? count(months, 'month') : count(Math.floor(months / 12), 'year')
}

const fullMonths = (from, to) => (to.getFullYear() - from.getFullYear()) * 12 + to.getMonth() - from.getMonth()
   - (to.getDate() < from.getDate() ? 1 : 0)

/** 'Added 23.09.2026 · 3 months ago', empty when nothing is known. */
export function addedText(task, now = new Date()) {
   if (task.createdAt) return `Added ${formatDate(task.createdAt)} · ${timeAgo(task.createdAt, now)}`
   return task.knownSince ? `Added before ${formatDate(task.knownSince)}` : ''
}
