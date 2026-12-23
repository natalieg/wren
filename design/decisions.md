# Decisions — reference

The "why" behind decisions made along the way, kept out of `_ROADMAP.md` on purpose so the roadmap itself stays short and scannable. Look here when you want the reasoning, not just the outcome.

## Edit UI: popup, not inline icon (2026-07-28)

Claude originally suggested a dedicated edit icon (matching the delete ✕ pattern). Natalie pushed back with two arguments that won:
- The row is already tight (checkbox, label, time chip, delete — see the squish bug fixed 2026-07-28), and a task item will only grow more fields over time (energy, XP, `#area`, project link, recurring pattern...). A popup absorbs that growth without the row getting more cluttered; inline editing doesn't scale the same way.
- **Jakob's Law**, backed by a quick competitive check — 4 other task apps tested, all four use an edit popup, so that's the pattern users already carry into Wren.

Popup trigger: the row's click-to-toggle moved to the checkbox only, freeing the rest of the row to open the popup. Also added a Sunsama-style shortcut: hover a task + press `c` to mark it complete.

## Finished-tasks sorting: two filtered lists, not one sorted array (2026-07-28)

`tasks.filter(t => !t.done)` / `tasks.filter(t => t.done)`, not a single sorted array — `.filter()` preserves order so no sort comparator is needed, and it gives the finished section a natural seam to become its own collapsible area, resolving the archive-vs-collapse question from `design/life-balance.md`.

## Time MVP: the full "started at" vision (2026-07-31)

Only the first, narrow piece of this is built (`startedAt` persisted to localStorage, seeded fresh once per calendar day). Rest of the vision, captured so it doesn't need re-explaining:

- **Per-task cascading estimate:** task 1's estimated finish = `startedAt` + task 1's time. Task 2's estimate = task 1's estimated (or real, once it exists) finish + task 2's time. Each task's estimate is seeded by the previous task's finish, not by a shared `now`.
- **Why no live-ticking clock:** deliberately avoided. Not everyone wants active time tracking, and a continuously-updating `now` forces that on everyone. Instead: checkpoint timestamps. When a task is checked done, that moment becomes its "real finished" timestamp; "real time spent" is the difference between that and the previous checkpoint (or `startedAt` for the first task). The *next* task's estimate then cascades from this last real checkpoint, not from a live clock. Gives real-vs-estimated data (feeds the ManicTime-comparison future idea) without an always-running timer UI.
- **Day-boundary reset — genuinely unresolved, not just deferred for effort reasons:** a hard midnight reset doesn't work for night-shift-style users. Real candidates for later: a user-configurable "day resets at X" setting, or tying the reset to the (not-yet-built) end-of-day journal / to "when the user finishes planning the day" rather than a clock time at all. Today's implementation is deliberately the simplest placeholder (same-calendar-day check) specifically *because* the better answer isn't known yet — don't treat the current logic as a real design decision, it's a stopgap.
- **"Restart starting time" (later):** for when an unplanned break/distraction throws off the day's plan — resets the baseline so downstream estimates aren't cascading-wrong from a stale start. Label would change from "Started at" to "Restarted at" when used. Not built.

## Time MVP: projected finish time as its own field, not inline (2026-07-31)

Estimated finish time per task ("Task 1 20min" → "12:30") displayed as a separate field to the *right* of the task row, not folded into `TaskItem` itself — two visually distinct boxes per row, e.g. `[ Task 1  20min ]  [ 12:30 ]`.

Why:
- Times stacking in their own column read far easier than times embedded inline in each row — a column of numbers scans faster than the same numbers scattered across rows.
- This is a cheap way to simulate a low-level "timeline" (this is `ROADMAP.md` Phase 2's projected-finish-time concept, pulled forward) without building the real timeline visualization yet (`design/day-planning.md` sketch 1j, "soft timeline rail" — still not needed for this).
- A show/hide toggle at the top removes it from view entirely when she doesn't want it.

**Not decided yet, on purpose:** the actual layout/display mechanism (how the second field sits next to `TaskItem` without breaking the current row layout). Explicitly deferred to when this is actually built, not decided now.

## Time MVP: tracked vs. inferred actual time (2026-08-01)

The problem: a naive "actual time = now − last checkpoint" calculation breaks down across idle gaps. If Natalie wanders away from the tool for 3 hours, then marks a 10-minute task done, that task's "actual time" reads as 3h. Worse, if she then marks several more tasks done in quick succession right after (catching up on a batch), those get near-zero actual time each — the checkpoints are only seconds apart in real click-time, even though the tasks themselves took real time earlier.

Rejected: always falling back to the estimate as "actual." Simple, but throws away the auto-tracking value entirely — including for the common case where she *did* stay engaged and a task's real elapsed time is exactly the useful signal (e.g. catching chronic under/overestimation).

**Decision:** the fix isn't a universal plausibility bound — it's distinguishing *how* a task got marked done:
- **Actively tracked** (has an explicit running/started state — ties into the not-yet-built running-task/focus-mode feature): trust the real elapsed time as-is, even when it overruns wildly. An overrun here is real data about Natalie's estimation habits, not noise to smooth away.
- **Inferred purely from checkpoint cascade** (no explicit tracking session — the current MVP's only mode): apply a sanity-bound fallback to the task's own estimate when the observed delta looks implausible in *either* direction — too long (AFK gap) or too near-zero (batch-finished after being away).

**Deferred to a later version:** a finish-time confirmation prompt ("Spent 3h on this? [Yes] / [No, use estimate] / [Manual]"), configurable in settings. Not built now — this pass only nailed the underlying model, not the UI.

**Not decided yet:** where exactly the "implausible" threshold sits for the inferred case (a multiple of the estimate? a flat cap?) — revisit once actively-tracked tasks actually exist, since that's what the bound needs to *not* apply to.

## Backend/database: Python + FastAPI over a hosted option (2026-07-27)

Considered Supabase (faster, less to learn) vs. Python + FastAPI + SQLite. Chose FastAPI deliberately, not as the easy default — Natalie wants real backend skills for career reasons, already has Python from another project, and works alongside a backend dev she wants to understand better. Full writeup: `design/data-architecture.md`.

## Backlog: Next Up limit, dates and bucket horizons (2026-12-22)

Next Up stops pushing everything into the next day ("nicht auch noch einen eimer voll tasks vorgesetzt bekommen nur weil man die 'aufgeschoben' hat"). Prototype: https://claude.ai/artifact/U1ft859wAwndztGe3wKwTv

- **Limit:** per day, switchable between x tasks and x hours. Every task has an estimate (default value), so hours always work. Tasks with a fixed date take their slots first, Next Up fills the rest in list order without skipping. One exception: a single task bigger than the whole limit still comes along if the day would otherwise be empty.
- **Layout:** Next Up starts with a "Morgen" box (with the limit controls on it), below it "wartet". A line with a label underneath read upside down, because a labelled divider reads as a heading for what follows.
- **Prognose:** waiting tasks show `~ab Fr`, and "wartet" shows "alles durch bis Mo". Both move with the limit, so you can see at a glance whether an intense week needs 4h a day instead of 2h. Next Up is sorted as a timeline: by day, with fixed dates at the top of their day.
- **Fixed date** (set by you): the task comes into the day on that date and counts toward the limit. Dragging a task into the Morgen box sets it to tomorrow ("das ist ja eine bewusste entscheidung in dem moment"). Dragging a dated task inside Next Up changes its date, and a hint says so while you drag.
- **Soft date** (from Next Week): the task goes back to Next Up on that day, at the end, and queues behind the limit like any other task. Next Week defaults to "in 7 Tagen", because next Monday would pile everything onto Monday. Can be switched to next Monday.
- **Buckets as horizons:** dated tasks only ever move closer, never further out than where you put them: Someday → Next Week at ≤7 days → Next Up at ≤3 days → day. A small notice like "→ Next Up" shows the jump. Undated tasks stay where you put them. Nothing moves because of the limit forecast, since tasks jumping around with every turn of the slider would make the buckets unreadable.
- **Postponed:** tasks pushed out of today land at the top of Next Up and count up a quiet `2×` counter (from the 2nd time on, ↻ already means recurring).
- **Backlog settings live on the Backlog page** (inline panel), not only in /settings ("das sind settings die nur 'backlog' was angehen"): limit, what Next Week means, the 3/7 day thresholds.
- **Later:** custom buckets (name + horizon, e.g. Next Month 30d, Next Quarter 90d). Build buckets as a list with horizons from the start so this stays cheap. Open questions there: what happens to tasks when a bucket is deleted, and shortcuts 1/2/3.
- **Habits stay out of this.** Waiting habit copies currently sit in Next Week with an `activationDate`. That's a workaround: they belong on the habit page, and a real "pause habit" goes to the habits roadmap.

## Habits: pause as its own list (2026-12-23)

A real pause, built before the DB after all.

- **`paused` is a fourth list** next to active, backlog and done, not a flag on the habit. Every page already filters by list, so paused habits vanish from the day, the backlog and the projects without extra checks, and old habits need no migration.
- **"Paused" means paused.** Habits waiting for their next day are active, they only wait ("'paused' sollen wirklich nur habits sein die aktiv den flag 'paused' haben").
- **Same date field for both:** "Date" on backlog tasks and "Back on" on paused habits play the same role, so they share place and look. Without a date the pause is open-ended.
- **Pause periods are saved** (`recurring.pauses`), so the strip shows those days as rest instead of missed.
- **Delete habit** ends it for good. Before, the safety net for cleared tasks brought it right back.
- **Retire is a list too** (`retired`), built on the pause: a finished chapter that keeps its count and settings. No keyboard shortcuts on retired habits, a stray key would bring one back.
- **No archive for now:** pause, retire and delete cover it.
