// "20m" / "1h" / "1h 30m" — the space only appears when there are leftover minutes
export const formatTime = (minutes) => {
   if (minutes < 60) return `${minutes}m`
   const hours = Math.floor(minutes / 60)
   const leftoverMinutes = minutes % 60
   return leftoverMinutes ? `${hours}h ${leftoverMinutes}m` : `${hours}h`
}

// stopwatch shape, always "m:ss" — the three cases you had all produced the same
// thing, padStart already covers 0:05 and 0:45
export const formatTimeWithSeconds = (seconds) => {
   const minutes = Math.floor(seconds / 60)
   const leftoverSeconds = seconds % 60
   return `${minutes}:${String(leftoverSeconds).padStart(2, '0')}`
}

export const secondsToMinutes = (seconds) => Math.floor(seconds / 60)
export const minutesToSeconds = (minutes) => minutes * 60

// "1.5" and "1,5" both mean 1.5 — NaN when it isn't a number
export const parseHours = (value) => Number(String(value).trim().replace(',', '.') || NaN)

// typed text in 'min' or 'h' -> whole minutes, NaN when it isn't a number
export const parseDuration = (text, unit) => Math.round(parseHours(text) * (unit === 'h' ? 60 : 1))

// the way back: 90 -> "90" in min, "1.5" in h (two decimals at most, 20 min is "0.33")
export const formatDuration = (minutes, unit) =>
   String(unit === 'h' ? Math.round(minutes / 60 * 100) / 100 : minutes)

// What a task actually cost, in minutes: real tracked time once there's at least
// a full minute of it, otherwise the estimate. 
// LATER this could be changed in user settings - maybe user wants to track short tasks
export const effectiveMinutes = (trackedSeconds, estimateMinutes) =>
   secondsToMinutes(trackedSeconds || 0) || estimateMinutes

// German 24h clock, e.g. 14:05 — no AM/PM, colon separator.
// Accepts a Date or an ISO string (localStorage round-trips Dates as strings).
export const formatClockTime = (date) =>
   new Date(date).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', hour12: false })

// 'HH:mm' from an <input type='time'> -> ISO timestamp for today (or `now`'s day) at that time
export const timeValueToToday = (value, now = Date.now()) => {
   const [hours, minutes] = value.split(':').map(Number)
   const date = new Date(now)
   date.setHours(hours, minutes, 0, 0)
   return date.toISOString()
}

export const formatDate = (date) =>
   new Date(date).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })

export const formatDayMonth = (date) =>
   new Date(date).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })

export const formatDatePlusName = (date) => {
   const d = new Date(date)
   const options = { weekday: 'long', month: 'long', day: 'numeric' }
   return d.toLocaleDateString('en-GB', options) // rest of application is in english, day names should match
}

export const formatDateWithTime = (date) => {
   const d = new Date(date)
   const options = { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }
   return d.toLocaleDateString('de-DE', options)
}