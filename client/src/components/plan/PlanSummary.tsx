import type { FullPlan, Question, Risk } from '@creativeops/shared';
import { BriefQualityScore } from './BriefQualityScore';

interface Props {
  plan: FullPlan;
  briefQualityScore: number | null;
  questions?: Question[];
  risks?: Risk[];
}

export function PlanSummary({ plan, briefQualityScore, questions = [], risks = [] }: Props) {
  const phases = plan.phases ?? [];
  const totalHours = phases
    .flatMap((p) => p.tasks ?? [])
    .reduce((sum, t) => sum + (t.estimated_hours ?? 0), 0);

  const totalTasks = phases.flatMap((p) => p.tasks ?? []).length;

  return (
    <div className="bg-surface-1 border border-surface-3 rounded-xl p-5 mb-6">
      {briefQualityScore != null && (
        <div className="mb-4">
          <BriefQualityScore score={briefQualityScore} />
        </div>
      )}

      {plan.summary && (
        <p className="text-sm text-zinc-300 leading-relaxed mb-4">{plan.summary}</p>
      )}

      <div className="flex gap-6">
        <div>
          <p className="text-2xl font-bold text-white">{phases.length}</p>
          <p className="text-xs text-zinc-500">phases</p>
        </div>
        <div>
          <p className="text-2xl font-bold text-white">{totalTasks}</p>
          <p className="text-xs text-zinc-500">tasks</p>
        </div>
        <div>
          <p className="text-2xl font-bold text-white">{totalHours}</p>
          <p className="text-xs text-zinc-500">hours</p>
        </div>
        {questions.length > 0 && (
          <div>
            <p className="text-2xl font-bold text-amber-400">{questions.length}</p>
            <p className="text-xs text-zinc-500">open questions</p>
          </div>
        )}
        {risks.length > 0 && (
          <div>
            <p className="text-2xl font-bold text-red-400">{risks.length}</p>
            <p className="text-xs text-zinc-500">risks</p>
          </div>
        )}
      </div>
    </div>
  );
}
