import { useState, useRef } from 'react'
import { DndContext, DragOverlay, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'

// one DndContext per page, wrapping every TaskGroup on it — dragging between two lists
// is only possible inside a shared context, so this never belongs in TaskGroup itself.
// className styles the wrapper the sections actually sit in — DndContext renders no DOM
// of its own, so without it there is no element between the page and the lists to space
// onDragFinish(id, fromList) runs once per drag with the list it started in — live moves
// across lists can't tell that anymore, e.g. for counting a postpone
export default function TaskDndArea({ onReorder, onMoveAcrossLists, onDragFinish, renderDragOverlay, className = 'flex flex-col gap-2', children }) {
    // the id under the cursor right now, only used to render the floating preview
    const [draggedId, setDraggedId] = useState(null)
    const startListRef = useRef(null)
    // below 8px it stays a click and opens the task modal instead of starting a drag
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
    )

    // a collapsed TaskSection keeps its rows mounted at zero height (for the collapse
    // animation) rather than unmounting them, so dnd-kit still measures and can target
    // them — closestCenter has no notion of "hidden". Drop any zero-size candidate before
    // ranking by distance, which leaves the section's own header (always real height) as
    // the only valid target while it's collapsed.
    const collisionDetection = (args) => {
        const measurable = args.droppableContainers.filter((c) => {
            const rect = args.droppableRects.get(c.id)
            return rect && rect.width > 0 && rect.height > 0
        })
        return closestCenter({ ...args, droppableContainers: measurable })
    }

    // fires while dragging, whenever the hovered target changes. Handing a list change
    // over here rather than waiting for the drop is what makes the target open a gap
    // under the cursor — otherwise the task only appears there once you let go
    const handleDragOver = ({ active, over }) => {
        if (!over || active.id === over.id) return
        onMoveAcrossLists?.(active.id, over.id)
    }

    const handleDragStart = ({ active }) => {
        setDraggedId(active.id)
        startListRef.current = active.data?.current?.task?.list ?? null
    }

    const finish = (id) => {
        onDragFinish?.(id, startListRef.current)
        startListRef.current = null
    }

    const handleDragEnd = ({ active, over }) => {
        setDraggedId(null)
        // over is null when the drop lands outside any sortable
        if (over && active.id !== over.id) onReorder(active.id, over.id)
        finish(active.id)
    }

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={collisionDetection}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
            onDragCancel={({ active }) => { setDraggedId(null); finish(active.id) }}>
            <div className={className}>{children}</div>
            {/* follows the cursor on its own layer, so the preview stays put even when the
                lists underneath reset it — which is what makes a drop onto 'finished',
                where no live move happens, stop feeling chopped */}
            {/* no drop animation: it flies the preview to where the row ends up, and a
                collapsed or reordered target is a zero-height box further down the page,
                so the task looked like it fell to the bottom instead of landing */}
            <DragOverlay dropAnimation={null}>
                {draggedId != null ? renderDragOverlay?.(draggedId) : null}
            </DragOverlay>
        </DndContext>
    )
}
