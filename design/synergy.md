# Synergy: what affects what

What touches what in Wren, so a new feature doesn't forget half of it. *Why* something is the way it is lives in `decisions.md`, *when* it came in the changelog.

**✅ built · 💭 planned**, planned parts are ideas and not promises. Update this file when a connection changes, not for every feature.

## Checklist for a new feature
- **Every list:** does it make sense for active, backlog, paused and done?
- **Special tasks:** what happens with a habit, a time block, the running task?
- **Next day:** what does the rollover do with it?
- **Copies:** should "Duplicate" and the next habit task inherit the new field?
- **Everywhere to edit it:** edit modal, right click menu, shortcut (`Shortcuts.md`)
- **Old data:** what if the field is missing?
- **Numbers:** does it change history, project time or habit counts?

## ✅ Tasks: four lists
A task is always in exactly one list (`task.list`).

| List | Shows on | Going in | 
|---|---|---|
| `active` | day list, project | goes to the end, loses bucket and dates |
| `backlog` | backlog, project | leaves its block. From active: `postponed` +1, goes to the front |
| `paused` | habits page only | habits only. Leaves its block, loses bucket and dates |
| `retired` | habits page only | like `paused`, but never comes back by itself. Ends a running pause |
| `done` | finished tasks | history entry, habit count +1. Undoing takes both back |

Rules: `utils/taskTransitions.js`. Changing the list any other way skips them.

## ✅ Backlog and dates
| Date | Lives on | On that day |
|---|---|---|
| fixed (`activationDate`) | backlog tasks, waiting habits | into the day list |
| soft (`softDate`) | undated Next Week tasks | back to the end of Next Up |
| back on (`pauses[].until`) | paused habits | habit resumes |
| pin (`fixedStart`, habits: `fixedTime`) | any open task | a time of day, not a day to come back |

- **Affects:** fixed dates take their slot in the Next Up limit first. Dated tasks move to closer buckets on their own.
- **Affected by:** the limit and the 3/7 day settings. Unfinished tasks on the day list take slots too. Habits skip the limit.
- **"Blocks only" projects** aren't shown on the Backlog page and take no slots. Their undated tasks stay in Next Up until a block takes them.
- 💭 Auto time blocks (later) take up time of the day, so the limit will have to count them.

## ✅ Habits
A habit has no object of its own, it only exists as its tasks. `recurring.id` is the habit, the task id is one round.

- **Affects:** day list (one new task per round), history (its data for the 7-day strip), backlog (waiting rounds, hidden by default)
- **Affected by:** rollover, rhythm, pause, retire. Goals and end dates could retire a habit on their own later.
- **Next round keeps:** name, time, project, rhythm, count, notes (checklist reset). Everything else starts fresh.
- **Losing the last task** would end the habit, so deleting or clearing brings a new one to Next Up. Only "Delete habit" really ends it.
- **Postponed counter** (tasks too): on how many days it was put off. Once per day, coming back the same day takes it back. For habits, finishing (also a past day), a new rhythm or a picked day resets it, each can be switched off in the habits settings; `recurring.postponedTotal` keeps the lifetime number, `recurring.postponedDays` the days (▷ in the 7-day strip). Habits left open overnight only count when switched on (habits settings).
- **Paused and retired days** count as rest, not as missed. Both are saved in `recurring.pauses`.
- **Rhythm changes** are logged in `recurring.rhythmLog` (`[{ from, rhythm }]`, no log = never changed), for the statistics later.
- **Ticking a past day** moves the open task to its next due day (and back when unticked). It stays when it was worked on or its day was picked by hand.

## ✅ Time blocks
A block is a task with `kind: 'block'`, its members point to it with `blockId`.

- **Affects:** estimates of the day. Finishing or deleting a block releases its open tasks.
- **Affected by:** projects. A block takes only tasks of its own project or without one. Changing a task's project can take it out of the block.
- Blocks never go to the backlog.

## ✅ Projects
- **Affects:** which block a task fits in. "Blocks only" projects hide loose day tasks until a block takes them.
- **Affected by:** tracked time of its tasks, which adds up to the weekly minutes
- **Deleting one:** tasks are kept without project or deleted too. Habits survive both.

## ✅ History
- A copy of the task at the moment it was finished. Later edits to a finished task don't reach it.
- **Shown by day worked:** a task appears on every day it was tracked (`trackedByDay`), finished or not. Only computed for the page (`utils/workdays.js`), so deleting an open task removes its "worked on" days too.
- **Affects:** habit strip, project time, week overview
- **Affected by:** finishing, undoing, ticking a past habit day. Deleting a task or habit leaves it alone.

## ✅ The next day
Runs once when Wren is opened on a new day, not while it stays open. Order (`useTaskRollover.js`):

1. dated tasks move to closer buckets
2. Next Up fills the day up to the limit, what's left from before counts
3. tasks and waiting habits whose date has come, then spread tasks without a session today go back to waiting
4. soft dates return to Next Up
5. pauses that are over
6. finished habits get their next round
7. finished tasks are cleared (if switched on)
8. expired pins move into the notes

6 has to come before 7: the next round is copied from the finished task.

## ✅ Subtasks
A task always has its own planned time. It's only empty when someone clears it on purpose, which is rare.

- **Subtasks:** a real list on the task (`subtasks`), own times are optional. Blocks have none.
- **Timer:** there is one, a running subtask (`runningSubtaskId`) counts for its task too. Ticking it moves the timer to the next open one.
- **Play on the task** starts the subtask worked on last, else the first open one. Setting on the task list: "Play starts: open subtask / task in general".
- **General time** belongs to no subtask. It shows from one minute on, grey in the bar.
- **Tracked time by hand:** changing it on a subtask changes the task's by the same amount, booked on today.
- **Sync time:** planned time = sum of the subtasks, `ownTime` keeps the old one. On by default, off per task, or by typing a planned time.
- **Copies** with "Sync with copies" share notes and subtasks, ticks included. They keep their own time, so sync time is off for them by default.
- **Next habit round:** keeps them unticked, unless "Sync Notes" is off.
- **Affects:** planned time, progress bar, counter in the task row. Ticks never count as tracked time.
- **"Done for today"** (`backlog.restDay`): worked on but not finished, waits at the top of Next Up. Doesn't count as postponed.

## ✅ Time left over several days
- A row shows today's time and what was left this morning (`onDay` in `utils/trackedByDay.js`). The edit modal keeps the whole task.
- **Affects:** day total (done / left), time blocks, the Next Up hour limit
- Time from before the split existed has no day and counts as today's.

## ✅ Spreading a task over days
`dayPlan: { day: minutes }` on the task, logic in `utils/dayPlan.js`. Optional, planned in the big edit modal. Not for habits and blocks.

- **Missed session:** past days don't count, the time is "without a day" again. Nothing gets moved around on its own.
- **No session today:** once all the time has a day and none of it is today, the task leaves today at once and waits in the backlog, dated to its next session. Doesn't count as postponed. Planning a part for today brings it back.
- **"Suggest days"** fills the emptiest days. The load per day (`utils/dayLoad.js`) is an estimate: day list, sessions, Next Up forecast, habits.
- **Copies** start without a plan.
- Spreading replaces copies across days, not copies on the same day.
- **Worked on today without a part for today:** once the time without a day is used up, the row and the timer sound go by the whole task (`goalToday`), the finish time still leaves the later sessions out.
- **Day plan:** with a part planned for today, only that part counts for the finish time. Without a plan everything stays as it is.
- **More than planned today:** the timer just keeps running, the extra time comes off what has no day yet, then off the next sessions.
- **"Done for today":** the task waits for its next planned session. Without one it goes to the top of Next Up.
- **Ticking off with open subtasks:** the big tick finishes the whole task, a short hint offers "Done for today" instead. With "Warn about open subtasks" on (task list settings, off by default) Wren asks first.
- **Affects:** estimates of the day, done / left, timer sound (rings after today's part), the task's date in the backlog, the Next Up hour limit
- **Affected by:** planned and tracked time, finishing (frees the days)

## 💭 Goals
"Draw a tree 100 times", "200 pages until March".

- **Would affect:** habits (reached = retire?), projects (progress), planning (what a deadline means per day)
- **Would be affected by:** habit count, tracked time, pauses (does a deadline move along?)
- Open: does a goal belong to a habit, a project, or stand on its own?

## 💭 Challenges
A set of habits over 30/60/90 days, compared at the end. Details: `_Habits Roadmap.md`.

- **Would affect:** start minutes of its habits, growing habits, the next challenge
- **Would be affected by:** history (days done, minutes), pausing, retiring or deleting a habit in the middle
- Open: does pausing a habit pause its part of the challenge? Can a habit be in two challenges?
- Needs data that survives "Delete habit", so the comparison doesn't lose its past.
