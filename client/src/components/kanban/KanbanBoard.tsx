import { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import type { Task, TaskStatus, ReorderTaskPayload } from '@creativeops/shared';
import { useTasks, useReorderTasks } from '../../api/tasks';
import { KanbanColumn } from './KanbanColumn';
import { KanbanCard } from './KanbanCard';
import { Spinner } from '../ui/Spinner';

interface Props {
  projectId: string;
}

const STATUSES: TaskStatus[] = ['todo', 'in_progress', 'done'];

export function KanbanBoard({ projectId }: Props) {
  const { data: tasks, isLoading } = useTasks(projectId);
  const reorderTasks = useReorderTasks(projectId);
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!tasks || tasks.length === 0) {
    return (
      <div className="text-center py-20">
        <p className="text-zinc-500 text-sm">No tasks yet — generate a plan first to populate the board.</p>
      </div>
    );
  }

  // Group tasks by status, sorted by order_index
  function getColumn(status: TaskStatus): Task[] {
    return (tasks ?? [])
      .filter((t) => t.status === status)
      .sort((a, b) => a.order_index - b.order_index);
  }

  function handleDragStart(event: DragStartEvent) {
    const found = (tasks ?? []).find((t) => t.id === event.active.id);
    setActiveTask(found ?? null);
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveTask(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const allTasks = tasks ?? [];
    const activeTask = allTasks.find((t) => t.id === active.id);
    if (!activeTask) return;

    // Determine target status
    const overId = String(over.id);
    const isColumnDrop = (STATUSES as string[]).includes(overId);

    let targetStatus: TaskStatus;
    let targetColumn: Task[];
    let insertBeforeId: string | null = null;

    if (isColumnDrop) {
      // Dropped directly on a column (empty area)
      targetStatus = overId as TaskStatus;
      targetColumn = getColumn(targetStatus);
      insertBeforeId = null;
    } else {
      // Dropped on another card
      const overTask = allTasks.find((t) => t.id === overId);
      if (!overTask) return;
      targetStatus = overTask.status;
      targetColumn = getColumn(targetStatus);
      insertBeforeId = overId;
    }

    // Build updated order for the target column
    // Remove active task from it if it was already there
    const columnWithoutActive = targetColumn.filter((t) => t.id !== activeTask.id);

    let newOrder: Task[];
    if (insertBeforeId === null) {
      // Append to end
      newOrder = [...columnWithoutActive, activeTask];
    } else {
      const insertIdx = columnWithoutActive.findIndex((t) => t.id === insertBeforeId);
      if (insertIdx === -1) {
        newOrder = [...columnWithoutActive, activeTask];
      } else {
        newOrder = [
          ...columnWithoutActive.slice(0, insertIdx),
          activeTask,
          ...columnWithoutActive.slice(insertIdx),
        ];
      }
    }

    // Build payload: moved task + all tasks in target column that shifted
    const updates: ReorderTaskPayload[] = newOrder.map((t, idx) => ({
      id: t.id,
      status: targetStatus,
      order_index: idx,
    }));

    // If moved cross-column, only need to send the moved task's new position
    // If within-column, send all reordered tasks (arrayMove already handled above)
    if (activeTask.status !== targetStatus) {
      // Cross-column: also keep the source column clean — no gaps
      const sourceColumn = getColumn(activeTask.status).filter((t) => t.id !== activeTask.id);
      const sourceUpdates: ReorderTaskPayload[] = sourceColumn.map((t, idx) => ({
        id: t.id,
        status: activeTask.status,
        order_index: idx,
      }));
      reorderTasks.mutate([...updates, ...sourceUpdates]);
    } else {
      // Within-column reorder — use arrayMove result
      const sameColumnTasks = getColumn(targetStatus);
      const oldIdx = sameColumnTasks.findIndex((t) => t.id === activeTask.id);
      const newIdx = insertBeforeId
        ? sameColumnTasks.filter((t) => t.id !== activeTask.id).findIndex((t) => t.id === insertBeforeId)
        : sameColumnTasks.length - 1;
      const reordered = arrayMove(sameColumnTasks, oldIdx, newIdx < 0 ? sameColumnTasks.length - 1 : newIdx);
      const withinUpdates: ReorderTaskPayload[] = reordered.map((t, idx) => ({
        id: t.id,
        status: targetStatus,
        order_index: idx,
      }));
      reorderTasks.mutate(withinUpdates);
    }
  }

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-3 gap-3">
        {STATUSES.map((status) => (
          <KanbanColumn key={status} status={status} tasks={getColumn(status)} />
        ))}
      </div>

      <DragOverlay>
        {activeTask ? (
          <div className="rotate-1 scale-105">
            <KanbanCard task={activeTask} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
