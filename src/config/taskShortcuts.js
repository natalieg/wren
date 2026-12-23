import {DONE, ACTIVE, BACKLOG, PAUSED, RETIRED, NEXTUP, NEXTWEEK, SOMEDAY} from '../utils/constants'
import { canRestToday } from '../utils/restDay'

const isHabit = (task) => task.recurring?.active === true
const isRunning = (task, actions) => task.id === actions.runningTaskId
// a retired habit has no keys, a stray one would bring it back
const isOpen = (task) => task.list !== DONE && task.list !== RETIRED
// the running task is pinned to the top, so moving it does nothing
const canReorder = (task, actions) => task.list === ACTIVE && !isRunning(task, actions)

// Single source of truth for hover-driven task shortcuts, matched against
// data-task-context on the hovered element (see useTaskKeyboardShortcuts).
// The right click menu shows the same entries (see TaskContextMenu):
// label is a text or (task) => text, a new group starts with a line above it,
// hideInMenu keeps the key working but leaves the entry out.
// Mirrored in design/_Shortcuts.md — update both when changing this table.
const taskShortcuts = [
    {
        context: 'tasks',
        group: 'do',
        key: ' ',
        label: 'Start tracking',
        // the key also stops a running task, the menu has no entry for that
        hideInMenu: isRunning,
        // works from the backlog too — starting tracking pulls the task into 'active' (see useTasks.startTracking)
        condition: isOpen,
        action: (task, actions) => isRunning(task, actions) ? actions.stopTracking() : actions.startTracking(task.id),
    },
    {
        context: 'tasks',
        group: 'do',
        key: 'c',
        label: 'Mark as done',
        condition: isOpen,
        action: (task, actions) => actions.toggleDone(task.id),
    },
    {
        // menu only, no key
        context: 'tasks',
        group: 'do',
        label: 'Done for today',
        condition: (task, actions) => canRestToday(task, isRunning(task, actions)),
        action: (task, actions) => actions.doneForToday(task.id),
    },
    {
        context: 'tasks',
        group: 'do',
        key: 'd',
        label: 'Duplicate',
        condition: (task) => !isHabit(task), // don't allow copying a recurring task
        action: (task, actions) => actions.handleCopyTask(task.id),
    },
    {
        context: 'tasks',
        group: 'move',
        key: 'a',
        label: (task) => task.list === DONE ? 'Mark as undone' : 'Move to today',
        // a paused habit has "Resume habit" for that
        hideInMenu: (task) => task.list === PAUSED,
        condition: (task) => task.list !== ACTIVE && task.list !== RETIRED,
        action: (task, actions) => actions.toggleActive(task.id),
    },
    {
        context: 'tasks',
        group: 'move',
        key: 'b',
        // an active task always lands in Next up and comes back at the next rollover
        label: (task) => isHabit(task) ? 'Not today' : 'Park in Next up',
        condition: (task) => task.list === ACTIVE,
        action: (task, actions) => actions.toggleActive(task.id),
    },
    {
        context: 'tasks',
        group: 'move',
        key: 'ArrowUp',
        label: 'Move to top',
        condition: canReorder,
        action: (task, actions) => actions.pushToTop(task.id),
    },
    {
        context: 'tasks',
        group: 'move',
        key: 'ArrowDown',
        label: 'Move to bottom',
        condition: canReorder,
        action: (task, actions) => actions.pushToBottom(task.id),
    },
    // backlog buckets, without the one the task is already in
    ...[['1', NEXTUP, 'Next up'], ['2', NEXTWEEK, 'Next week'], ['3', SOMEDAY, 'Someday']].map(([key, bucket, name]) => ({
        context: 'tasks',
        group: 'move',
        key,
        label: `Move to ${name}`,
        condition: (task) => task.list === BACKLOG && (task.backlog?.bucket ?? NEXTUP) !== bucket,
        action: (task, actions) => actions.handleFieldChange(task.id, BACKLOG, { ...task.backlog, bucket }),
    })),
    {
        context: 'tasks',
        group: 'delete',
        key: 'x',
        label: 'Delete',
        condition: (task) => !isHabit(task), // don't allow deleting recurring tasks via shortcut
        action: (task, actions) => actions.onDelete(task.id),
    },
]

export default taskShortcuts
