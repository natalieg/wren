export const SETTINGS_STORAGE_KEY = 'settings'

export const DEFAULT_SETTINGS = {
   rolloverHour: 4,
   // 'HH:mm' — the format <input type='time'> reads and writes natively,
   // parsed into a real timestamp in useDayActions, nowhere else
   defaultStartTime: '09:00',
   rolloverActive: true,
   autoDeleteFinished: false,
   // how much of Next Up moves into the new day: 'tasks' or 'hours', 0 = everything
   nextUpLimitMode: 'tasks',
   nextUpLimit: 0,
   // habits have their own page, the backlog hides them unless switched on
   backlogShowHabits: false,
   // habits still open at the day change count as postponed
   countUnfinishedHabits: false,
   // colors for the postponed counter of habits, from that many days on
   postponedColors: false,
   postponedYellow: 10,
   postponedRed: 20,
   // what sets a habit's postponed counter back to zero, manually = entry in the right click menu
   postponedResetOnDone: true,
   postponedResetOnReplan: true,
   postponedResetManually: false,
   // near days on the backlog read as 'day' (Fri) or 'date' (25.12.)
   backlogDayStyle: 'day',
   // Next Week tasks come back to Next Up 'days' (in 7 days) or 'monday' (next Monday)
   nextWeekMode: 'days',
   // dated backlog tasks move to Next Up / Next Week this many days before their day
   nextUpAheadDays: 3,
   nextWeekAheadDays: 7,
   // planned time = sum of the subtasks, can be changed per task
   syncSubtaskTime: true,
   // play on a task starts its open subtask, off = time only counts for the task
   playStartsSubtask: true,
   // ticking a task with open subtasks: true asks first, false only shows a short hint
   warnOpenSubtasks: false,
   // off = plan mode: estimates count from the last action, not from now
   liveEstimates: false,
   // breather between tasks, minutes are changed in the add-task row
   bufferEnabled: false,
   bufferMinutes: 5,
   timerSound: 'shortBell',
   breakSound: 'shortBell',
   timerSoundEnabled: true,
   breakSoundEnabled: true,
   finishedSoundEnabled: true,
   soundVolume: 0.7,
   // LATER users can add own break types through settings 
   breakTypes: [
      { id: 'break', name: 'break', emoji: '🍵', color: 'blue', enabled: true },
      { id: 'gaming', name: 'gaming', emoji: '🎮', color: 'red', enabled: false },
      { id: 'social', name: 'social', emoji: '🫂', color: 'yellow', enabled: false },
   ],
   breakTimes: [5, 10, 15, 20]
}

// merges over defaults so a new setting added later still gets a sane value
// for anyone with an older settings object already saved
export function loadSettings() {
   try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY)
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS
   } catch (e) {
      console.error('Failed to load settings from localStorage:', e)
      return DEFAULT_SETTINGS
   }
}
