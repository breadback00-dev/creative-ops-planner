import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import type { Task, TaskStatus } from '@creativeops/shared';
import { KanbanCard } from './KanbanCard';
import { cn } from '../../lib/utils';

interface Props {
  status: TaskStatus;
  tasks: Task[];
}

const COLUMN_META: Record<TaskStatus, { label: string; accent: string; badge: string }> = {
  todo:        { label: 'Todo',        accent: 'bg-zinc-500',  badge: 'bg-zinc-700 text-zinc-300' },
  in_progress: { label: 'In Progress', accent: 'bg-amber-500', badge: 'bg-amber-500/20 text-amber-300' },
  done:        { label: 'Done',        accent: 'bg-emerald-500', badge: 'bg-emerald-500/20 text-emerald-300' },
};

export function KanbanColumn({ status, tasks }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const meta = COLUMN_META[status];

  return (
    <div
      className={cn(
        'flex flex-col rounded-xl bg-[#0a0a0f] border border-[#18181f] transition-colors',
        isOver && 'border-brand-500/40 bg-surface-1',
      )}
    >
      {/* Accent bar */}
      <div className={cn('h-1 rounded-t-xl', meta.accent)} />

      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2.5">
        <span className="text-sm font-semibold text-white">{meta.label}</span>
        <span className={cn('text-xs font-medium px-1.5 py-0.5 rounded-md', meta.badge)}>
          {tasks.length}
        </span>
      </div>

      {/* Cards */}
      <div
        ref={setNodeRef}
        className="flex flex-col gap-2 px-2 pb-2 group"
        style={{ minHeight: '200px' }}
      >
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <KanbanCard key={task.id} task={task} />
          ))}
        </SortableContext>
      </div>
    </div>
  );
}
