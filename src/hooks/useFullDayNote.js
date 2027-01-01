import { useState } from 'react'
import { withoutBlocksOnly } from '../utils/blocks'
import { heldBackBy } from '../utils/nextUpLimit'
import { logicalDayKey } from '../utils/rollover'
import { loadSettings } from '../utils/settings'

const KEY = 'fullDayNote'
const todayKey = () => logicalDayKey(new Date(), loadSettings().rolloverHour)

function loadNote() {
   try {
      return JSON.parse(localStorage.getItem(KEY))
   } catch {
      return null
   }
}

/** Set at the day change when old tasks filled the limit, so an unchanged day list doesn't look like a bug.
 * Kept for that day ({ day, count }), or until it's closed. */
export default function useFullDayNote() {
   const [note, setNote] = useState(loadNote)
   const save = (next) => {
      setNote(next)
      localStorage.setItem(KEY, JSON.stringify(next))
   }

   // taskList as it was before the day change moved anything
   const noteFullDay = (taskList, blocksOnlyProjects) => {
      const { rolloverActive, nextUpLimitMode: mode, nextUpLimit: limit } = loadSettings()
      const day = todayKey()
      const count = rolloverActive ? heldBackBy(withoutBlocksOnly(taskList, blocksOnlyProjects), { mode, limit }, day) : 0
      save(count ? { day, count } : null)
   }

   return { heldBackCount: note?.day === todayKey() ? note.count : 0, noteFullDay, closeFullDayNote: () => save(null) }
}
