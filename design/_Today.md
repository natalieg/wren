hey ich hab mehrere kleine/grosse themen, wenn ich viel auf einmal schreiben lass trotzdem versuchen in kleinen steps durchzugehen

das erste was mir grad auffaellt:
1. [x] die neue art wie subtasks angezeigt werden ist nicht optimal, text wird nicht vollstaendig angezeigt. der sollte zu jedem zeitpunkt vollstaendig lesbar sein

2. [x] evtl fuers backlog: optimieren wie subtasks eingetragen werden. es ist ok das es die loesung ueber das inputfeld gibt fuer fast input, aber eine 2. inputleiste die sich aufmacht wenn man 'add subtask' drueckt waere sicher sinnvoll

3. [x] 'done for today' sollte immer angezeigt werden sobald man an dem tag zeit auf den task getrackt hat , nicht nur wenn der timer laeuft, vllt kann man hier den 'pause'/'done for today' btn auch etwas optmieren, wenns fuer den platz sinn macht vllt eher mit icon buttons arbeiten als mit text, und dann halt hover information - kanns ein das das auch ein bug ist der mit dem abhaken von subtasks zu tun hat die nicht aktiv getrackt werden. 

4. [x] UX: beim alten modal war das quick edit von tracked/planned zeit deutlich besser, einfacher.
- [x] ich find das absolut absurd das ich da erst draufklicken muss und 2. das dann die position von planned/tracked vertauscht ist. logisch ist immer tracked/planned, so wie es auch ueberall steht, nicht ploetzlich positionswechsel.

5. [x] calc bug: wenn ich ein subtasks abgehakt habe wir die zeit nicht in das planning uebernommen. dort steht weiterhin '20min left' statt 10.  passiert bei subtasks die 'einfach abgehakt' werden ohne aktives time tracking 

---

6. [ ] ich glaube das system fuer 'next up' vom backlog funktioniert nicht richtig. ich kanns nicht so einfach beweisen weil das sehr viel damit zu tun hat das der rollover ausgeloest wird. aber ich glaube der nimmt sowohl alles was im auto rollover war PLUS dem was im backlog steht. evtl mischt da sogar rein was ich am tag zurueckgestellt habe. das ist nicht so sinnvoll weil dadruch der wrokload trotzdem immer groesser wird. das muessten wir aber etwas im detail besprechen und testen 
	- 🤖 confirmed: unfinished tasks didn't count in the limit, so 3 old + limit 5 = 8
	- [x] 🤖 step 1: Next Up only fills up to the limit, unfinished tasks count. Tomorrow box shows what's open today and what only fits once that's done. "Time Block Only" projects are left out, with a hint
	- [ ] 🤖 check the morning after: the limit on a real new day
	- [ ] 🤖 step 2: "Park in Next up" as top (B, like now) and bottom (Shift+B), "Move to top / bottom" for Next Up tasks in the backlog
	- [ ] 🤖 step 3: waiting tasks say "at the earliest" (`Fri+`) instead of a day that keeps moving
	- [ ] 🤖 step 4: a hint on the day list when nothing new comes in ("5 tasks left from before, nothing new today")
	- [ ] 🤖 the day loads in the big edit modal ("Suggest days") still count tasks of "Time Block Only" projects

- [ ] 🤖 think about it: "left" on the day list only drops once a task is finished. Time tracked or ticked off today isn't taken off yet, so it differs from the open time in the backlog (which also leaves habits out)
- [ ] 🤖 open question: should the moon ("Done for today") also show when only subtasks without minutes were ticked?

7. [ ] kann ich leider nicht replizieren: ich hatte beim input ins task modal im notes bereich mal einen bug gehabt das der string nicht weitergegangen ist sondern am letzten char hing und der immer wieder ueberschrieben wurde, war komisch, keine ahnung was wir da testen koennen. ist nur einmal passiert war aber sonderbar 
	- 🤖 watch it: seen again on 27.12., only with very fast typing, chars got lost or reset. Not in the Windows editor, gone after a reload
	- 🤖 fixed one possible cause (`useStorageSync`): a second open tab saved older text back. If it comes back: how many tabs were open, and was one of them opened a while ago?

---

8. [ ] habits und 'aufgeschoben' sobald ein habit neu geplant wird, sollte der den 'procrastination counter' verlieren. wir koennen gern ein 'lifetime procrastinated' counter internal machen. aber die idee ist hier das wenn ein user darauf aufmerksam wird das ein habit mehrmals verschoben wurde und er dann neuplant, das das dann quasi ein kleiner 'neuanfang' ist 
	- 🤖 code is in, not looked at together yet, no tests of its own: a new rhythm or a picked day resets the counter, "Not tomorrow" doesn't. `recurring.postponedTotal` keeps the lifetime count

9. [ ] - im task modal gab es irgendwo ein label das ueber drei zeilen ging. leider finde ich das nicht mehr das muessten wir suchen und gucken wie das besser darzustellen ist

### 🤖 Live test: 0.12.0 (`feat/habit-pause`) — 2026-12-24
Best with real tasks over the day. Something feels off: write it right below the point.

**Subtasks**
- [ ] 🤖 sound: starting a subtask is silent, it only rings when the task's planned time (or today's part) runs out while the timer is on
- [ ] 🤖 tracked and planned time of a subtask: typing, arrow keys, scrolling (click into the field first)
- [ ] 🤖 progress bar: with two subtasks worked on, track the first one. The second part should move along evenly
- [ ] 🤖 tick the running subtask: the timer jumps to the next open one
- [ ] 🤖 `[] sketch 30m` + Enter in the notes, and "Turn x checkboxes into subtasks" on an old task
- [ ] 🤖 "Sync time with subtasks" on and off, the old time comes back
- [ ] 🤖 duplicate with "Sync with copies": ticks show up in both

**Finishing**
- [ ] 🤖 tick a task with open subtasks: hint at the bottom, "Done for today" brings it to Next Up
- [ ] 🤖 same with "Warn about open subtasks" on (gear on the task list): Cancel, Done for today, Finish all

**Several days**
- [ ] 🤖 big mode: spread a long task, "Suggest days", "Clear plan"
- [ ] 🤖 plan everything for later days: the task leaves today, "When" shows the date. + on Today brings it back
- [ ] 🤖 plan 30 min for today: list and finish time only count those 30
- [ ] 🤖 the day after: a planned task comes back on its day, a missed part is "without a day" again
- [ ] 🤖 history with real data: a task shows on every day it was worked on, the week bars look right

**Habits**
- [ ] 🤖 pause (with and without "Back on"), resume, retire, "Bring back", delete
- [ ] 🤖 the day after: subtasks of a habit are unticked again

- [x] BUG: 'delete habit' from the dialog doesnt actually delete a habit 
	- 🤖 built, test in browser: own action `deleteHabit`, ends the habit for good, finished tasks stay as plain ones
- [ ] DELETE PROJECT
- [ ] ARCHIVE PROJECT

- [x] ❗duplicate sollte nicht nur bei tasks funktionieren die auf 'active' stehen
	- 🤖 built, test in browser: works in the backlog too, the copy of a finished task lands on today
- [x] nachpflegen: tasks zu projekten hinzufuegen im edit window
	- 🤖 built, test in browser: edit modal now has project, date ("Date" / "Back on"), rhythm, pause/resume, duplicate and delete. Function first, the look comes later
	- 🤖 new look after design round 3, test in browser: subtasks + notes left, timer and settings as plain text right. A new option is one more `RailItem`
	- 🤖 real subtasks (`utils/subtasks.js`), `[] sketch 30m` + Enter, "Turn x checkboxes into subtasks", "Sync time", "Done for today" (modal + right click)
	- 🤖 built, test in browser: play per subtask. One timer, the seconds count for the subtask and the task
	- 🤖 built, test in browser: the list shows today's time and what's left, the history shows a task on every day it was worked on
	- 🤖 bug, found on the way: finishing a running task lost its last minutes (up to 5) in the history
	- 🤖 built, test in browser: big mode with day plan ("spread over several days", "Suggest days", what each day already holds)
	- [x] 🤖 ticking a task with open subtasks: hint with "Done for today", setting "Warn about open subtasks" asks first, test in browser
	- [x] 🤖 tracked time of a subtask is editable, progress bar grows without jumping, fully planned tasks leave today on their own
- [x] 🤖 backlog: Tomorrow box shows the weekday like the other days, "Show days as" in the backlog settings
- [x] 🤖 `synergy.md`: what affects what, with a checklist for new features
- [x] 🤖 bug, found on the way: undoing or removing any finished task also deleted every day from the history that only has breaks (`removeFromHistory` in `useHistory.js`)

- [ ] nachdenken: task der laenger als 2h dauert, wie koennen die stunden ueber mehrere tage verteilt dargestellt werden, so dass auch die history die tasks richtig abbildet, und der task auch eine eigene history besitzt
	- 🤖 design round 3 on the canvas: subtasks, spreading over days, "left" in the list. Decided so far: `synergy.md`
- [x] 🤖 settings panel on the task list itself (like the backlog): "Play starts" and "Sync subtask times"
	- 🤖 built, test in browser: play picks an open subtask, "on: …" in the row, progress bar split by subtask, "general" time
- [x] 🤖 "Added … · 3 months ago" at the bottom of the edit modal. Older tasks only say "Added before …", the date was never stored

### 🤖 Next Up limit: `feat/nextup-limit` — 2026-12-22 · PRIO
🤖 All steps done, released as 0.11.0. Details: `decisions.md` (2026-12-22).

- [x] 🤖 bug: dragging tasks out of the Tomorrow box doesn't work (fixed dates and habits)
- [x] 🤖 bug: no visual feedback anymore when a dragged task targets the box (placeholder off since the flicker fix)
- [x] 🤖 bug: tasks couldn't be dragged into a full box. Dragging in now plans them for tomorrow, even over the limit; ↓ on an overfull box sends one back
- [x] 🤖 bug: no sorting inside the Tomorrow box
- [x] 🤖 habits: `↻ habits` filter on the backlog (off by default, box shows "+1 habit"), ↓ "Not tomorrow" on habits in the box
- [x] 🤖 test drag & drop from Next Week / Someday into Next Up and the box
- [x] 🤖 known gap: dragging from the day list into Next Up doesn't count as postponed (only `b`, menu and "Clear day" do)
- [x] 🤖 4. Next Week: soft date in 7 days, back to the end of Next Up; dated tasks move closer (3/7 days); settings panel on the Backlog page

### 🤖 Best of both: `visuals` branch — 2026-12-21
Take the sidebar and the input row, keep my own list. One mini step at a time: small diff, look at it together, test, commit, then the next one. `visuals` stays untouched as reference.
🤖 Steps 1–8 merged as 0.10.0 (PR #16), open leftovers are in the roadmap too.

- [x] 🤖 1. new branch from `main`, bring over only the sidebar commit (`41aad07`)
- [x] 🤖 2. task input: arrow inside the name field, "min" inside the time field (`TaskInput.jsx`)
- [x] 🤖 3. block input: same look (`BlockInput.jsx`). Arrow keys keep their 0.5h steps, no 0.1h. Mouse wheel works too (0.5h steps), same as on the task's time field
- [x] 🤖 4. task/block switch as two buttons + the taller row, in Tailwind, no `tasklist.css` (`DayInput.jsx`)
- [x] 🤖 5. the add top/bottom arrow keeps its position when switching task ↔ block (state moves up into `DayInput.jsx`)
	- [x] 🤖 input row and list end at the same edge, clock times got a narrow column (`taskLayout.js`)
	- [x] 🤖 block input: project dropdown, projects show as a flag, free topics stay text, new projects can be created from there (`ProjectPicker.jsx`)
- [x] 🤖 6. click on the unit in the time field switches min ↔ h (120 min = 2 h). Tasks always start in min, blocks in h. Only the display changes, minutes stay what gets saved (`DurationInput.jsx`)
- [x] 🤖 7. real hover info: shows immediately and styled, with the shortcut, instead of the browser's slow `title`. Any element with `data-tip` gets it (`TooltipLayer.jsx`), used on the input row, task rows and block headers
	- [ ] 🤖 the other pages still use `title`
- [x] 🤖 8. context menu for tasks: everything the shortcuts can do right now, with the key next to it. Fed by `taskShortcuts.js`, so new shortcuts show up by themselves (`TaskContextMenu.jsx`). Habits: "Not today" and "Delete habit" (asks first)
	- [ ] later: ask before deleting a task that already has tracked time ("x min tracked, really delete?")
- [ ] shortcuts do nothing while the cursor is still in the add field, also right after adding. `Escape` could leave the field

Open, needs thinking first:
- [ ] "today" area: small panel as it is, the wide bar, or something in between

Stays as it is: list with single cards, Next up outside the list, `⫸`, ↻ only as a marker, ✕ where it is, no column header.

Later, maybe:
- [ ] list settings (e.g. show column header), hours step for blocks via context menu
- [ ] setting to switch the hover info off, stays on by default. First see if it bothers at all
- [ ] bring back the occult vibe, the page feels too cold. Own symbols instead of generic icons
- [ ] two themes: the pastel one and a witchy one (dark, leaves, gold, Cinzel). Reference: first project view, commit `87c2557`

**09.12.26**
Habits:
differ between active/inactive habits, maybe put those inactives to the bottom would make more sense

-  we need to fix wren so i can open it in two tabs and it doesn't overwrite itself
	- ✅ 🤖 merged (`useStorageSync`)
- ✅ 🤖 shortcut `↑` pushes an active task to the top (counterpart to `↓`), merged
- timeblocks for projects should be duplicatable too; later maybe finetuning like "3x 1h timeblock"
-  'real' update every 5min or something so i can see a real representation of todays plan, right now i do that through starting/ending a break or a task so it 'resets' the current timeframe, but this cannot be the only solution xD
	- 🤖 built: Settings → "Live estimates" (`feat/live-estimates`, PR via link)

### 🤖 Habits (v0.9.0, `feat/habits-page`) — 2026-12-09
Habits page above Projects lists every recurring task. Rhythm picker (daily / every x days / weekdays) works on rollover: not-due copies wait in the backlog with an `activationDate` and come back on their day. "Every x days" counts from the last done day; an undone habit stays. Habits carry their notes (checklist reset to 🟦), "Sync Notes" in the modal switches it per habit.
- [ ] 🤖 test live over the next days: rhythms, `next: Th` on the habits page, notes carried / not carried
- [ ] 🤖 known gap: changing the rhythm while a copy already waits keeps that copy's old date
- [ ] 🤖 rhythms still to come: x days per week, x days per month (shown every day until the quota is met), then week view (like Pixeltag, incl. vague rhythms), then balancing
- [ ] 🤖 Figma ideas for the row: habit icon, "strength" score instead of streak (success rate of the last x weeks, only counted from `startDate` on), dots for the last days
- [ ] 🤖 idea, later: a day simulator in dev settings to jump days back/forward, rollover things are hard to test

### Backlog Bereich:
- [ ] wochenview
- [ ] monatsview
- [ ] 🤖 later: a "later" area for plans with a start ("yoga every day from next year on")

### 🤖 Habit ideas, sorted — 2026-12-13
Small but visible as often as possible, so nothing gets lost. Per-day habit data already exists: every finish lands in `history` with its full `recurring` block, even when finished tasks get auto-deleted.

Now (no data-model change):
- [ ] 🤖 last 7 days strip per habit, read from history. Glyphs instead of bubbles: ✦ done, ✧ due but missed, · rest day (rhythm), today highlighted. Hover shows the date
	- 🤖 built, test in browser: `utils/habitDays.js` (+8 tests), `pages/habits/HabitStrip.jsx`. Days before the first record count as rest; rhythm changes apply backwards
- [ ] 🤖 step 2: tick a missed day afterwards (writes a history entry for that day + bumps `count`)
	- 🤖 built, test in browser: click a glyph = tick/untick that day, today's glyph = checkbox. Backfills are `backfilled: true` history entries (0 min, noon); real finishes can't be unticked from the strip
	- [ ] think about the "0 min" on backfilled history entries, might not be what we want later (planned time? ask on tick?)
- [ ] 🤖 mark habits with a full strip special (7/7 successful days, or however many the rhythm asked for)
- [ ] 🤖 add habits right on the habits page, not only through the task list
- [ ] 🤖 a real "paused" state for habits (on break in general, not just unplanned for today)
	- 🤖 built, test in browser: "Pause habit" in the right click menu and the edit modal, "Resume" in the folded Paused section. Own list `paused`, only visible on the habits page; paused days count as rest
- [x] 🤖 "Retire" with its own folded section and "Bring back"
	- 🤖 built, test in browser: right click menu, edit modal, and "Retire instead" in the delete dialog
- [ ] 🤖 later: end goals and end dates ("until end of March") retire a habit by themselves. No archive for now, maybe later
- [ ] 🤖 emoji per habit (`recurring.emoji` via `patchHabit`), clicking it ticks the habit, replaces the checkbox

Soon (design first, then build):
- [ ] 🤖 end goals ("draw a tree 100 times"): `target` next to `count`. Decide what happens at 100/100
- [ ] 🤖 growing habits: start time → target time with a growth step (e.g. ballet 5 → 40 min), "reset" to a softer start. Settings like growth speed. Variants first
- [ ] 🤖 statistics + weekly balance: as much info at once as possible, not hidden per habit. Sketch: planned vs finished curve ("evaluate current rhythm"), area grid with % ("consider rebalance"). Artifact with variants before building
- [ ] 🤖 activity heatmap (GitHub style) for history/statistics
- [ ] 🤖 pixel images (https://claude.ai/artifact/CqztFqumYtEuCykCB3gEdp), after statistics

Later (needs a real week overview, or the DB):
- [ ] 🤖 time-budget goals ("2h a week", split into days by itself)
- [ ] 🤖 rules for pulling habits into the day (priority, longest gap, least done) + weekly/monthly challenges with special goals and projects
- [ ] 🤖 monthly/quarterly reviews: how habits perform, change scheduling. Until then: Obsidian Rückblick
Backlog buckets should be plain places, no logic of their own. Wording + sorting by activation date:
- **Next Up** = due tomorrow, incl. habits whose activation date is tomorrow
- **This Week** = due within the next 7 days OR until Sunday (setting)
- **Next Week** = same system as This Week, one week later
- **Someday** = everything later
- [ ] 🤖 rename buckets + sort tasks into them by `activationDate` (right now waiting habits land in "Next Week" even when due tomorrow, because Next Up gets promoted wholesale at rollover)
- [ ] 🤖 show the activation date on backlog tasks and/or a small badge "in 3 days"
- [ ] 🤖 the activation date needs a place in the UI (add row? edit modal?), decide by looking at the screen first

### 2026-11-06 notes
- 🟦 take subnotes to recurring tasks (wrote this before, but it keeps being important)
	- ✅ 🤖 2026-12-09: habits carry notes, checklist resets, "Sync Notes" off = notes only for the day
- 🟦 marker for "uncheck checked" per recurring: some recurrings carry a todolist that can just be finished, others have subtasks that are recurrings themselves
	- e.g. recurring "day planning": I take Wren notes in it, they must not get lost if I forget to copy them out → "carry over, don't reset"
	- e.g. "lesen" with subgoals 5 pages, 10 pages → reset every day
	- could be a toggle at the top next to "synch notes", doesn't sound that complex
	- long term: context menu for subtasks (or finally real subtasks) to forward a note into a project. Needs my own design thinking first, not now
- 🟦 "fix" the hangover: now that time synchs, there's no clear sign the day is still stuck on yesterday
	- today I didn't notice I hadn't refreshed. Idea: when Wren is open at rollover time, do a real refresh, with a banner "refresh in x minutes, refresh now?"
	- what matters: it's obvious "oh, this is still yesterday's stuff" (things already ticked, recurrings hidden because done yesterday)
- 🟦 maybe show somewhere at the top when the day would be finished if planned like this
- 🟦 (Obsidian meta weekplan: marking meetings finished with real tracked time, e.g. 30 instead of 60 min. Torn on it: the real goal is a weekplan in Wren)
- is it possible to get an early integration of clickup into wren? eg project related, connecting the 'solverint' project to the one sitting in clickup - evaluate, plan after
	- 🤖 2026-11-06: agreed to look at it, after vacation is fine. Bridge only, Wren stays the goal
	- 🤖 start small: one-way import ClickUp → one Wren project, "sync" button, read-only. Pattern exists already: Trello credentials in `utils/trello.js`
	- 🤖 check first: ClickUp API token in localStorage ok? Does the API allow browser calls (CORS), or do we need a small Vercel function as proxy?
- only in projects:
	- maybe there can be a limit to how many tasks wander from 'next up' into 'today' by themselves? eg its very unlikely that i manage more than 5h of tasks in one day

### 🤖 Tracking belongs to the day it happened (HIGH, look at Wed/Thu)
"its something that really really messing with my head right now". Tracked time should count for the day/week it happened, not the day a task gets ticked done. Tasks were reset to 0 by hand on 2026-11-03 as a stopgap.
- Symptoms: a block adopting a task with old tracked time starts "over plan" (`blockStats` counts all of it); History files the *whole* `trackedTime` under the finish day; a recurring left unfinished starts the next day with yesterday's minutes
- Already there: `trackedByDay` on tasks (`utils/trackedByDay.js`), only used by `projectTime.js` for the week card. History and blocks ignore it
- Direction: work with copies. A task worked on but not finished gets closed for that day, a copy continues. Fits how tasks get extended already: small block per task, duplicate when it needs more
- [ ] 🤖 action "duplicate and close": closes the original (counts on its day), copy gets either the same planned minutes or the leftover (estimate − tracked)
- [ ] 🤖 settings: copy time = same as original / leftover / default x min
- [ ] 🤖 rollover (setting): worked-on unfinished tasks auto-close for their day, copy lands in today. Recurrings the same
- [ ] 🤖 blocks: with copies, earlier time stays on the closed original, so the block issue mostly disappears. Fallback idea: `blockBaseline` = trackedTime at join, earlier time shown separately, not editable
- Touches rollover, recurring, history, blocks → split into small steps first, start with the manual "duplicate and close"
- [ ] 🤖 mid-term: mark a task as "done yesterday" (2026-11-05: the 90 min study session from Wed was still on the list, deleting it was the only way to keep it out of today's history)

### 🤖 Live estimates (built on `feat/live-estimates`, test in browser)
- [ ] 🤖 test: Settings → "Live estimates" on, leave the tab for a while without a running task, come back → estimates start from now
While nothing runs, estimates count from a fixed anchor (`baseTimeOf` in `utils/taskEstimates.js`: day start, last finished task, last action), so after an hour away they sit an hour in the past. Good for plan mode, bad for real days.
- [ ] 🤖 setting `liveEstimates` (on/off) + checkbox row in Settings; off = today's plan mode
- [ ] 🤖 when on and nothing runs: every 5 min `setNewActionTime(new Date())`, small effect in `useTasks`
- [ ] 🤖 also refresh on `visibilitychange` (tab comes back), background tabs throttle timers
- [ ] 🤖 test with fake timers
- being ahead needs nothing extra: finishing a task already moves the anchor to its finish time
- effort: small, ~1h; estimate logic itself stays untouched

### 🤖 Buffer between tasks (built 2026-11-11 on `feat/live-estimates`, uncommitted)
Settings → "Buffer between tasks" (off by default). Shows a ☕ chip in the add row (–/+ in 5 min steps, 0–30). Estimates put the buffer after every task. After you finish a task, a breather card with a countdown appears, and "Start now" starts the next task.
- [ ] 🤖 test in browser: toggle on, finish a task → breather card + next estimate shifted by the buffer
- [ ] 🤖 check: chip size/height next to the time input, colors (gold) in the card
- [ ] 🤖 check: "☕ 10m breather" gap rows between day-list tasks (`BufferGap` in `components/tasks/TaskGroup.jsx`), not inside blocks
- [ ] 🤖 decide: sound when the breather ends? (not built, card just disappears)
- [ ] 🤖 decide: hide the card while a break (🍵) runs? (right now only a running task hides it)
- [ ] 🤖 decide: buffer inside time blocks? (right now a block counts as one unit, buffer only after it)
- [ ] 🤖 decide: show buffer in TimeProgress "left"? (right now "left" is task time only)
- [ ] 🤖 maybe: "skip" without starting a task (right now "Start now" = start tracking the next task)
- code: `utils/buffer.js` (pure helpers), `pages/tasklist/BufferChip.jsx` + `Breather.jsx`, `bufferMs` in `utils/taskEstimates.js` (`cursor = estimate + bufferMs`, `baseTimeOf` adds it to finish times)

### 🤖 Lovely List (`feat/lovely-list`) — review before merge
Built by Claude on 2026-10-21/22 and not walked through yet. It's a second view over the same tasks, plus one optional `lovely` flag. Designs: https://claude.ai/artifact/ToJfqw4Zo6ynhh82sbCgHS (board 4)

Code walkthrough:
- [ ] 🤖 `utils/lovely.js` + tests: `isLovely`, `finishedToday`, `bloomCount`, `otherSecondsToday` (moths), `weaveLovely`/`canWeave`, `dayEndOf`/`splitAtDayEnd`
- [ ] 🤖 `pages/lovely/`: `LovelyList.jsx` (the page), `LovelyRow.jsx`, `LovelyBlock.jsx`, `Vase.jsx`, `Washi.jsx`, wrapper `Lovely.jsx`
- [ ] 🤖 wiring: `weaveLovelyTasks` in `useTasks.js`, ✿ toggle in `TaskEditModalBody.jsx`, `/lovely` route in `App.jsx`, `tasklist/LovelyLink.jsx`
- [ ] 🤖 `recurring.js` `nextOccurrence` now carries `lovely` to the next copy
- [ ] 🤖 styles: Caveat font (`index.html`, `--font-hand`), `.paper-dots` `.marker-*` `.hand-box` `.pastel` `.washi-edge` in `index.css`
- [ ] 🤖 assets: small webp copies in `src/assets/img/lovely/`; the big originals from `img/more` are in the Recycle Bin
- [ ] 🤖 round 2: weave opens the day with one lovely task; `doneInPlace` (setting `lovelyDoneInPlace`, toggle on the page); "little things" shortlist (`hooks/useShortlist.js`, `Shortlist.jsx`, key `shortlist` in the backup); `AddToToday.jsx` reuses the daylist's `DayInput`

To-dos before merge:
- [ ] 🤖 use it for a few days, then decide what stays
- [ ] 🤖 tune colors/pastel filter by eye (washi, moths), and the flower angles in the vase (`SLOTS` in `Vase.jsx`)
- [ ] 🤖 roadmap entry, changelog + version bump on merge
- [ ] 🤖 after merging, the deploy needs the `nextOccurrence` fix too, or lovely habits lose their ✿ at rollover
- [ ] 🤖 same for `shortlist` in `BACKUP_KEYS`: until merged, the deploy's export drops the shortlist

Open questions:
- [ ] 🤖 day end is a constant (`DAY_END_HOUR = 23`): make it a lovely list setting? per weekday?
- [ ] 🤖 hidden "after 23:00" tasks still count in the daylist's estimates. Should the daylist know the day end too? (Phase 10 "real deadline")
- [ ] 🤖 weave rule (after each block / ~90 min of loose work): right rhythm? Make it a setting, or weave automatically on rollover?
- [ ] 🤖 marking only works in the modal: also a hover shortcut (`l`) or a ✿ on daylist rows?
- [ ] 🤖 moths: one per 30 min, max 8. Right pace?
- [ ] 🤖 shortlist: a picked item leaves the list and lands as a 10 min task. Keep repeatable items instead? Own estimate per item? Should it suggest on its own when a block runs empty, not only the whole day?
- [ ] 🤖 "done in place" is chronological (finish order), since finished tasks lose their stored position. Good enough, or remember the spot?
- [ ] 🤖 from the canvas, not built: energy picker (tiny/cozy/full sizes, needs per-task size data), "three lines" journal field, pressed-flower week as a weekly look-back
- [ ] 🤖 recurring tasks don't carry `project` either (not lovely-specific, a micro task)

Known gaps:
- [ ] 🤖 no drag & drop on the lovely page, reordering happens on the daylist
- [ ] 🤖 a running block's general time isn't shown on the lovely page
- [ ] 🤖 finished loose tasks gather under "done today" instead of keeping their place

### Pinned tasks (v0.8.9) — review
- [ ] 🤖 check the code: scheduler in `utils/taskEstimates.js` (`scheduleActiveTasks`), pinned rows in `TaskGroup.jsx`, 📌 tag in `TaskItem.jsx`, input in `TaskEditModalBody.jsx`
- [ ] 🤖 evaluate styling: 📌 tag, `┈ free ┈` gap line, conflict pink, wider time box in the modal
- [ ] 🤖 known gap: with no timer running, estimates count from a past base time, so "free" minutes can show too big
- [ ] 🤖 known gap: list/modal treat a pin as expired at midnight, data cleanup runs at the rollover hour (4am)
- [ ] 🤖 missed pins: a pin whose time passed (unticked) only turns pink while a timer runs. Idea: own "missed" look whenever pin time < now, ~3 lines in the scheduler + a test

### Pinned tasks — auto-start (open, not built)
Two kinds of pins, which probably need different behavior:
- **Planned time** (lunch at 12): soft, can happen later, no auto-start
- **Appointment** (meetings): hard, should auto-start, ideally with a ping ~5min ahead

Open questions:
- [ ] 🤖 how does a task say which kind it is? (task setting, later the `appointment` type)
- [ ] 🤖 something is running at pin time: switch to the appointment, or only ping?
- [ ] 🤖 Wren was closed at pin time: start late on open, or skip?
- [ ] 🤖 on a break at pin time: end the break, or wait?
- [ ] 🤖 the ping: sound, browser notification, or both? how far ahead, fixed or a setting?
- [ ] 🤖 background tabs throttle timers, so the check has to compare against timestamps, not count ticks

### Projects (slim v1) — follow-ups
- [ ] 🤖 polish base design for projects
- [ ] 🤖 show time for all tasks in a project
- [ ] 🤖 write 'fast import' function to transform brain dump into real tasks
- [ ] 🤖 think about more clean design inside the project area
- [ ] 🤖 consider displaying a 'single project view' for better clarity

## 🤖 Unified Activity Refactor (`design/unified-activity-model.md`)

- [ ] 🤖 Phase 1 — add `sessions[]` alongside existing fields (tasks + breaks), don't remove `trackedTime`/`finishedTimestamp` yet
	- [ ] 🤖 `useTracker.js` records start/stop pairs
	- [ ] 🤖 `useBreakTracking.js` writes sessions alongside `breakDurations`
	- [ ] 🤖 `useTasks.js`/`useTimeTracking.js` writes sessions alongside `trackedTime`
- [ ] 🤖 Phase 2 — point reads at `sessions[]` instead of old fields, one consumer at a time
	- [ ] 🤖 tracked-time displays (`TimeFlag`, task modal, `PausePanel.jsx`)
	- [ ] 🤖 History views (`DayEntry.jsx`, `WeekOverview.jsx`, `weekStats.js`)
	- [ ] 🤖 `breakTimeByType` (`utils/breaks.js`)
- [ ] 🤖 Phase 3 — merge task + break storage into one `activities` array
	- [ ] 🤖 lock in the final `Activity` shape (kind, list, sessions, kind-specific fields)
	- [ ] 🤖 legacy adapter for old `tasks`/`breakDurations`/`history` localStorage keys
	- [ ] 🤖 merge `TasksProvider`/`BreaksProvider` into one store
- [ ] 🤖 Phase 4 — history becomes a derived filter over `activities`, not a stored duplicate
	- [ ] 🤖 delete `addToHistory`/`addBreakToHistory`/`removeFromHistory`
- [ ] 🤖 Phase 5 — delete legacy fields + adapters once nothing reads them
	- [ ] 🤖 drop `trackedTime`/`finishedTimestamp`/`breakDurations` key

- [ ] copy button in task modal 
	- [ ] also 'copy for tomorrow' - automatically in 'next up' (if i want to keep the synch active there, i need to tackle those that are parked as well)

- [x] 📌auto copy new 🟦 subtasks into copied task of the same name family (checkbox directly below notes) 
	- [x] mvp: one directional, better: check state etc, but maybe this is only possible for real subtasks?



- [ ] in settings: security 'track for max x hours of inactivity' for when the user forgets to close the app 
	- [ ] this should also gett a flag 'auto stopped' so its easily seen as something that was kept running

- [ ] sort finished tasks by timestamp
- [ ] show timestamps in history?
- [ ] keybinds change : 
	- [ ] **t** for **next up** [tomorrow] 
	- [ ] **w** for **next week**
	- [ ] **b** for **backlog**

- [ ] contextmenu for tasks (right now we have shortcuts but no communication about what those are)
- [ ] floating panel parken - **research** wie einfach ist das, die floating panels irgendwo reinsnappen zu lassen um sie zu 'parken' und mehr uebersicht zu schaffen?
	- [ ] floaters ein [x] geben, die 'gexten' panele koennten sich rechts/links an einer leiste sammeln, dort waeren sie quasi minimiert und man kann sie jederzeit zurueckholen bei bedarf
### Project MVP
- simple project with 
	- name
	- active 
	- deadline
	- current status: [50 pages]
	- goal [200 pages]
	- daily goal [20 pages] -> those could convert to a form of 'habit'
		- maybe also how many sessions? `4 -> 5p each session`
		- daily goal could auto calc from deadline, left to goal etc
		- setting, maybe #later : `possible daily goal states:`
			- push: do more in the beginning, recalc daily goal after x days/weeks 
			- medium: do realistic, a bit more to have a buffer to the deadline (eg, the 'real' goal of 20pages per day only works if there is never a sick day etc)
			- minimum: just do the minimum you need to 'survive' for the deadline, but this holds the risk of not meeting the deadline if user misses a day. calculates daily for best match 
			- do more during weekdays
			- work on special days etc
		- daily goal set by user could display a potential 'finished by' date vs deadline 
	- time per x `user decision: per page, or per daily goal?
	- probably #later  visual representation of progress, could be done by a graph that shows bars for each day in color good in time/ slacking
- Meta Information: shows how much time user needs for all goals that are currently active every day

- [ ] Show 'tracked time' on task in sessions - needs implementation of new 'session started/session ended' timestamps 
	  eg: [name] tracked time [20m]
	  session 1 --- [10m] at [1pm]
	  session 2 --- [10m] at [3pm]

## Trello integration
- [ ] trello task abhaken, 
	- [ ] karte bekommt checkbox, 
	- [ ] beim abhaken landet es direkt in 'finished' -
- [ ] trello karte zu einem 'wren task' transformieren. 
	- [ ] wenn ich den abschliesse, beende ich auch die trello karte (abhaken) 
	- [ ] verwandelte karten koennten leicht anders gefaerbt sein und 
	- [ ] sollten in 'in progress/nextup' sein, je nacheem ob backlog oder 'active'  
- [ ] karten verschieben ueber pfeile, ich hab immerhin immernoch kein dnd xD,,

## Task Modal 'Time Feature' — parked
- [ ] [[Time Tracking 260801]] ( MVP) 
- [ ] [space] should toggle tracking inside the modal too
	- [ ] 🤖 heads up, not just "add a handler": `useTaskKeyboardShortcuts` bails out when focus is in an INPUT/TEXTAREA (line 22) and needs a hovered `[data-task-id]` element (line 25) — the modal has neither. And space *must* stay a space inside the textarea, so decide the rule first (e.g. only toggle when no field is focused)
- [ ] 🤖 maximise the modal for a proper focus view — the `□` in the window chrome is still decoration. Details in the roadmap's Future ideas
## rest

- [ ] settings: default task time
- [ ] duplicate task with [d] > bonus: add number to duplication [eg task2 if task was doubled], ideally it can count up numbering or add [1] at the end
- [ ] "Activate All" for the parking area
- [ ] [Badge] sum of parked items
- [ ] DND
- [ ] #rollover backlog 'next week' items: 
	- [ ] when a task is set to 'next week' it gets an 'activation date' (default 7 days from now, if the task is created on monday, it will activate next monday)
	- [ ] activation date can be edited in modal 
	- [ ] #later user can set in #settings what the default behaviour is 
- [ ] delete tasks from #history
- [ ] delete whole entry from #history 
- [ ] autsplit tasks that had some tracking from the previous day on rollover 
- [ ] give tasks put on #nextWeek an activation date 7 days from now #later settings: should it automate to 'monday' or '7 days in future'



## Soon:
- [ ] MVP #Project 
	- [ ] 1. Name, Time, Value [current, goal], Deadline
		- [ ] once deadline is set: calc how many [value] per day
	- [ ] Split task from project, most simple way - 'grab x minutes from project -> Tasklist'
		- [ ] maybe #later get "task" extraction in connection to deadline eg: deadline dictates that i should do 10 pages every day - extract standart task of '10 pages' or '+' task with 15 pages (could be boosted with percentile logic)
		- [ ] alt: define 'standart task' to extract eg 'standart task for this project is 10 pages for 2h', when the task is marked 'done' on the tasklist, the user gets a popup to confirm the output, the new sum is added to the project (or updated, depending if this is an accumulative goal or not)
	- [ ] custom unit - unit per hour / hour per unit whatever way is better
- [ ] bar on taskitem or 
- [ ] mini gamification: 
	- [ ] collect coins for each x that you not started gaming that day *or paused gaming* 
	- [ ] 'buy' gaming time from a repdefined pool of time 
	- [ ] 'gaming cards' are visible on the list but other color `eg red`
- [ ] optional: 'rest time' bar, shows the time between tasks, can be connected to a thing 'eg, gaming, procrastinating, talking etc' or a task (the task will then either be created or gets the time that passed)


## Later/Thoughts/sortme:

- [ ] #small Sort last checked task to top
	- [ ] give tasks a [finishedTimestamp], sort by that. this timestamp is need in the future anyway
- [ ]  #sidepanel #parking space evaluate if  could be at the side of the main list, collapsable, maybe dragging tasks into today but also with shortcut, maybe right arrow -> (if parking is left lol)
- [ ] real time log per task, right now the tracked time is just accumulated, muddying the 'real' tracked time per day
- [ ] soft 'deadline' per task for the day, can be useful to keep track if tasks are handled in the right time slot. indication could be:
	- goal: 13:00
	- until 1h left: estimate finish time is green
	- until 30min left: orange/yellow
	- goaltime is over: red
- #Project task shapes:
	- example: for projects, the shape is always the same. goal are x pages, each page needs:
		- rough sketch
		- clean sketch
		- lineart
		- color
		- finish
		- export ... etc
	- so it would be great if we could create a 'template' for each project (also save those in a library for later use, eg for other comics?)
	- the user can display both modes, reasoning: some artists like to work page to page, eg webtoon artists, print artists might prefer the 'all rough sketches first' etc
		- both displays always available:
			- display could be every page as master task, with ⬜⬜⬜ boxes/dots displaying the progress for each page
			- OR every step as a master task with same progress ⬜⬜⬜ etc 
			- benefit: user can always see the progress of the whole pages/phase
			- usability: next box is only unlocked if the prev phase is finished, this could also be set as conditional/nonconditional in the template (eg, pages are not really force connected, while linearts always need sketches first, tho usually one works linear, but sometimes it happens that one is able to finish page 20 before they finish page 19)
- if dashed line for every drag: **Yes — and it's genuinely one line.** Just don't pass `onMoveAcrossLists` to `TaskDndArea`. No live move means no list ever receives the real row, so the placeholder rule fires everywhere, and in-list sorting keeps its normal animation either way.

 ### dedicated work area
- dedicated 'work' space, this is for one project only, concentrating on the tasks for that project alone, can be useful for stuff like client projects, to not be distracted by other things
- can have its own 'time for today' bar at the top, eg i want to work 5h on this project today 
- has its own pomo session timer
- can sort through tasks like the user would on the main page, with just project related tasks 
- list handling - helping the user to decide between different tasks (important, now, small etc)
- this could in the long run ween me from clickup if it has its own time tracking overview (weekview for this project, time entries can be edited, relate to tasks, also a field for free time entry if its general work on project without tracking a special task)

### reward systems
- reward for longer work sessions, or general stuff 
	- eg work has three steps 1h minimum, 4h median, 6-7h 👑
	- maybe there could be somthing that indicates which state is reached at this point
	- some collactibles as reward for long long sessions, reaching those special goals
- could be implemented for almost everything that has recurring needs, areas or projects


#### Integrate in Roadmap:

- [ ] Task Priorities 
	- [ ] set priority on task [1,2,3]
	- [ ] sort by priority
	- [ ] priority on projects
	- [ ] [tasks on projects?]

### small Reward Sotre (pre req some gamification, or its just every x tasks or every x minutes of productivity)
	- play meaningful game for 1h (costs 6 tasks)
	- one picross
	- painting (ohuhu)
	- read 4-6 pages of a TBR book 
- Store could also give 'random reward' or shelf to buy from
- in contact with the whole 'gaming issue' maybe taking money away but not sure how good this would feel, balancing is always a question
### Feature Question
what kind of feature can i implement that
- motivates me to do more 'real' things in the morning
- do exercises first thing
- do exercsies twice
- reduce gaming
- reward me for doing my tasks (especially work)

### GAMIFICATION

strong connection to ragnarok online but with a twist

once we have areas, those can double as 'skills' or influence stats rather
eg yoga gives int and vit
rorgramming int and dex and so on

you start as an acolyte, you can choose your next class once youre level 12 AND you have the according skills: eg
20int 
20dex for aco

20dex
20 agi for archer and so on

i can use the ragnarok skilltree for further class progressions
you can progress through multiple skill trees but only after rebirth and the second class costs more skill points or something

gaming, junkfood etc make the chara lose hp
when the hp is below 20, they cannot earn exp, effectively blocking the user until they change their behaviour 

maybe include sp for class related skills eg 
blessing from aco : make you earn 20% more exp
agi from archer: make you gain more 40% exp from exercise activities
x from dancer: more exp from art related and so on

### Wandering Subtasks

connected to workblock tasks like my 'work for 45 minutes'
right now, if i doublicate tasks they all get the same subtasks which already helps, and having the top tasks i want to tackle for a project is great

some thoughts: this could also be done in the main project page, that i pin the 'tasks for this week' that i evaluate each week new, unfinished tasks can stay or pushed down to the backlog / with another deadline 
tasks with a deadline for this week sort themselves automatically into the block

i think if i think of tasks as a bigger picture than just 'task' as to-do, timeblocks themselves are a valid 'task' that dont hold a certain todo themselves but are rather connected to a project or an area and are populated by the tasks that are related to that area. this could also solve the 'how to introduce pomodoro' to the project, as timeblocks themselves can behave like pomodoro workblocks

### Desi Testing
- active/deactive als toggle
- notes area mit enter nicht verlassen
- tooltips xD (vor allem im edit window)