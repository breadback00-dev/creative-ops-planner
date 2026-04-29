import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Task } from '@creativeops/shared';
import { cn } from '../../lib/utils';

interface Props {
  task: Task;
}

export function KanbanCard({ task }: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'bg-[#0f0f17] border border-[#18181f] rounded-xl p-3 select-none',
        'transition-opacity',
        isDragging && 'opacity-40',
      )}
    >
      <div className="flex items-start gap-2">
        {/* Drag handle — 6-dot grid icon */}
        <button
          {...attributes}
          {...listeners}
          className="flex-shrink-0 mt-0.5 p-0.5 rounded text-zinc-600 hover:text-zinc-400 opacity-0 group-hover:opacity-100 cursor-grab active:cursor-grabbing focus:outline-none focus:opacity-100"
          aria-label="Drag handle"
          tabIndex={-1}
        >
          <svg
            width="12"
            height="16"
            viewBox="0 0 12 16"
            fill="currentColor"
            className="shrink-0"
          >
            <circle cx="3" cy="3" r="1.2" />
            <circle cx="9" cy="3" r="1.2" />
            <circle cx="3" cy="8" r="1.2" />
            <circle cx="9" cy="8" r="1.2" />
            <circle cx="3" cy="13" r="1.2" />
            <circle cx="9" cy="13" r="1.2" />
          </svg>
        </button>

        <div className="flex-1 min-w-0">
          {/* Title */}
          <p className="text-sm font-bold text-white leading-snug">{task.title}</p>

          {/* Badges */}
          <div className="flex items-center gap-1.5 mt-2 flex-wrap">
            {task.role && (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-xs bg-zinc-700 text-zinc-300 font-medium">
                {task.role}
              </span>
            )}
            {task.estimated_hours != null && (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-xs bg-zinc-600 text-zinc-300 font-medium">
                {task.estimated_hours}h
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
