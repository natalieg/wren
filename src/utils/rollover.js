// shifts the day boundary from midnight to `rolloverHour` — e.g. with rolloverHour=4,
// 3:59am still counts as part of "yesterday", not a fresh day
export function logicalDayString(date, rolloverHour) {
    const shifted = new Date(date.getTime() - rolloverHour * 60 * 60 * 1000)
    return shifted.toDateString()
}

// logical day as sortable 'YYYY-MM-DD' (local), comparable with < and <=
export function logicalDayKey(date, rolloverHour) {
    const d = new Date(date.getTime() - rolloverHour * 60 * 60 * 1000)
    return toDayKey(d)
}

const toDayKey = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const fromDayKey = (key) => {
    const [y, m, d] = key.split('-').map(Number)
    return new Date(y, m - 1, d)
}

// 'YYYY-MM-DD' -> 'Wed Dec 23 2026', the key of history days and trackedByDay
export const dayKeyToString = (key) => fromDayKey(key).toDateString()

// calendar math on day keys, setDate keeps it DST-safe
export function addDays(key, n) {
    const d = fromDayKey(key)
    d.setDate(d.getDate() + n)
    return toDayKey(d)
}

// 0 = Sunday … 6 = Saturday, like Date.getDay
export const weekdayOf = (key) => fromDayKey(key).getDay()

/** rolloverHour stays a plain int everywhere it's used — these two only exist so the
 * settings page can show it in an <input type='time'> next to defaultStartTime without
 * doing any time math itself. Minutes are dropped on the way back in, which is what
 * makes the field hours-only: typing 04:37 round-trips to 4 and redisplays as 04:00. */
// int <-> 'HH:mm', for the hours-only time field in settings
export const hourToTimeValue = (hour) => `${String(hour).padStart(2, '0')}:00`
export const timeValueToHour = (value) => Number(String(value).split(':')[0])
