import type React from 'react'
import type { ReactNode } from 'react'
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor, TouchSensor, useSensor, useSensors, type DragEndEvent,
} from '@dnd-kit/core'
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

export type HandleProps = React.ButtonHTMLAttributes<HTMLButtonElement>

/** Vertical list (or, with `grid`, a grid) sortable by a drag handle. `onReorder` gets the ids in their new order. */
export function SortableList<T extends { id: string }>({ items, onReorder, render, grid }: {
  items: T[]
  grid?: boolean
  onReorder: (ids: string[]) => void
  render: (item: T, handle: HandleProps, dragging: boolean) => ReactNode
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const ids = items.map((i) => i.id)
    onReorder(arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))))
  }
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={items.map((i) => i.id)} strategy={grid ? rectSortingStrategy : verticalListSortingStrategy}>
        {items.map((item) => (
          <SortableItem key={item.id} id={item.id}>
            {(handle, dragging) => render(item, handle, dragging)}
          </SortableItem>
        ))}
      </SortableContext>
    </DndContext>
  )
}

function SortableItem({ id, children }: { id: string; children: (h: HandleProps, dragging: boolean) => ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : undefined, position: 'relative' }}
    >
      {children({ ...attributes, ...listeners } as unknown as HandleProps, isDragging)}
    </div>
  )
}

export function DragHandle(props: HandleProps) {
  return (
    <button type="button" aria-label="Drag to reorder" className="touch-none px-2 py-2 text-black/30" {...props}>
      <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor"><rect y="0" width="18" height="2" rx="1" /><rect y="5" width="18" height="2" rx="1" /><rect y="10" width="18" height="2" rx="1" /></svg>
    </button>
  )
}

export function DeleteButton({ onClick, label = 'Delete' }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#ff3b30] text-white">
      <svg width="10" height="2" viewBox="0 0 10 2"><rect width="10" height="2" rx="1" fill="currentColor" /></svg>
    </button>
  )
}
