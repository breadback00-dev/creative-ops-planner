import type { PhaseWithTasks } from '@creativeops/shared';

interface Props {
  phase: PhaseWithTasks;
  index: number;
}

export function PhaseCard({ phase, index }: Props) {
  const totalHours = phase.tasks.reduce((sum, t) => sum + (t.estimated_hours ?? 0), 0);

  return (
    <div className="bg-surface-1 border border-surface-3 rounded-xl overflow-hidden">
      {/* Phase header */}
      <div className="px-5 py-4 border-b border-surface-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-6 h-6 rounded-full bg-brand-600/20 border border-brand-500/20 text-brand-300 text-xs font-bold flex items-center justify-center flex-shrink-0">
              {index + 1}
            </span>
            <div>
              <h3 className="font-semibold text-white text-sm">{phase.name}</h3>
              {phase.description && (
                <p className="text-xs text-zinc-500 mt-0.5">{phase.description}</p>
              )}
            </div>
          </div>
          <div className="text-right flex-shrink-0">
            {phase.duration_days && (
              <p className="text-xs text-zinc-500">{phase.duration_days} days</p>
            )}
            <p className="text-xs text-zinc-600 mt-0.5">{totalHours}h total</p>
          </div>
        </div>
      </div>

      {/* Tasks */}
      {phase.tasks.length > 0 && (
        <div className="divide-y divide-surface-3">
          {phase.tasks.map((task) => (
            <div key={task.id} className="px-5 py-3 flex items-center gap-4 hover:bg-surface-2/50 transition-colors">
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white truncate">{task.title}</p>
                {task.description && (
                  <p className="text-xs text-zinc-500 truncate mt-0.5">{task.description}</p>
                )}
              </div>
              <div className="flex items-center gap-4 flex-shrink-0">
                {task.role && (
                  <span className="text-xs text-zinc-400 hidden sm:block">{task.role}</span>
                )}
                {task.estimated_hours != null && (
                  <span className="text-xs text-zinc-500 w-12 text-right">{task.estimated_hours}h</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
