import { useState, useEffect, lazy, Suspense } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useProject, useUpdateProject } from '../api/projects';
import { Spinner } from '../components/ui/Spinner';
import { Button } from '../components/ui/Button';
import { PlanSummary } from '../components/plan/PlanSummary';
import { PhaseCard } from '../components/plan/PhaseCard';
import { PlanSkeleton } from '../components/plan/PlanSkeleton';
import { useGeneratePlan } from '../hooks/useGeneratePlan';
import { KanbanBoard } from '../components/kanban/KanbanBoard';
import { QuestionsList } from '../components/questions/QuestionsList';
import { RiskRegister } from '../components/risks/RiskRegister';
import { cn } from '../lib/utils';
import type { FullPlan, ProjectStatus } from '@creativeops/shared';

const STATUS_OPTIONS: ProjectStatus[] = ['draft', 'active', 'review', 'complete', 'archived'];

const STATUS_BADGE_CLASSES: Record<ProjectStatus, string> = {
  draft:    'text-zinc-400 bg-zinc-400/10 border-zinc-400/20',
  active:   'text-brand-400 bg-brand-400/10 border-brand-400/20',
  review:   'text-amber-400 bg-amber-400/10 border-amber-400/20',
  complete: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
  archived: 'text-zinc-400 bg-zinc-400/10 border-zinc-400/20',
};

// Lazy-load the PDF button — @react-pdf/renderer is ~300KB and only needed on demand
const PlanPDFButton = lazy(() => import('../components/pdf/PlanPDF'));

const TABS = ['Plan', 'Kanban', 'Questions', 'Risks'] as const;
type Tab = typeof TABS[number];

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('Plan');
  const { data: project, isLoading, error } = useProject(id!);
  const { generate, isGenerating, progressMessage } = useGeneratePlan(id!);
  const { mutate: updateProject } = useUpdateProject(id!);
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    if (searchParams.get('generate') === '1' && !isGenerating) {
      setSearchParams({}, { replace: true });
      generate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="text-center py-20">
        <p className="text-red-400 text-sm mb-4">Project not found.</p>
        <button onClick={() => navigate('/dashboard')} className="text-zinc-500 hover:text-white text-sm">
          ← Back to dashboard
        </button>
      </div>
    );
  }

  const currentPlan = project.current_plan as (FullPlan & { phases: NonNullable<FullPlan['phases']> }) | null;

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <button
          onClick={() => navigate('/dashboard')}
          className="text-xs text-zinc-500 hover:text-zinc-300 mb-3 flex items-center gap-1.5"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Dashboard
        </button>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-2xl font-bold text-white truncate">{project.title}</h1>
            {/* Status selector — styled to look like a badge */}
            <select
              value={project.status}
              onChange={(e) => updateProject({ status: e.target.value as ProjectStatus })}
              title="Change project status"
              className={cn(
                'inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full border cursor-pointer',
                'appearance-none bg-transparent focus:outline-none focus:ring-1 focus:ring-brand-500',
                STATUS_BADGE_CLASSES[project.status],
              )}
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s} className="bg-zinc-900 text-white capitalize">{s}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {/* PDF export — lazy-loaded, only shown when plan exists */}
            {currentPlan && (
              <Suspense
                fallback={
                  <button disabled className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-surface-2 border border-surface-3 text-zinc-600 cursor-not-allowed">
                    Export PDF
                  </button>
                }
              >
                <PlanPDFButton project={project} />
              </Suspense>
            )}
            <Button
              onClick={generate}
              isLoading={isGenerating}
              disabled={isGenerating}
              size="sm"
              leftIcon={
                !isGenerating ? (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                ) : undefined
              }
            >
              {isGenerating ? progressMessage || 'Generating…' : currentPlan ? 'Regenerate plan' : 'Generate plan'}
            </Button>
          </div>
        </div>
      </div>

      {/* Tab nav */}
      <div className="flex gap-0.5 mb-6 border-b border-surface-3">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              'px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors',
              activeTab === tab
                ? 'border-brand-500 text-brand-300'
                : 'border-transparent text-zinc-500 hover:text-zinc-300',
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Plan tab */}
      {activeTab === 'Plan' && (
        <div>
          {isGenerating && (
            <div className="mb-6">
              <div className="bg-brand-600/10 border border-brand-500/20 rounded-xl p-4 flex items-center gap-3">
                <Spinner size="sm" />
                <p className="text-sm text-brand-300">{progressMessage || 'Generating plan…'}</p>
              </div>
              <div className="mt-4">
                <PlanSkeleton />
              </div>
            </div>
          )}

          {!isGenerating && !currentPlan && (
            <div className="text-center py-20">
              <div className="w-16 h-16 rounded-2xl bg-surface-2 border border-surface-3 flex items-center justify-center mx-auto mb-4">
                <svg className="w-7 h-7 text-zinc-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <p className="text-zinc-400 text-sm mb-1">No plan yet</p>
              <p className="text-zinc-600 text-xs mb-5">Click &ldquo;Generate plan&rdquo; to create a scoped project plan with AI</p>
              <Button onClick={generate} size="sm">Generate plan</Button>
            </div>
          )}

          {!isGenerating && currentPlan && (
            <div>
              <PlanSummary
                plan={currentPlan}
                briefQualityScore={project.brief_quality_score}
                questions={project.questions ?? []}
                risks={project.risks ?? []}
              />
              <div className="space-y-3">
                {currentPlan.phases
                  .slice()
                  .sort((a, b) => a.order_index - b.order_index)
                  .map((phase, i) => (
                    <PhaseCard key={phase.id} phase={phase} index={i} />
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'Kanban' && (
        <KanbanBoard projectId={id!} />
      )}

      {activeTab === 'Questions' && (
        <QuestionsList projectId={id!} />
      )}

      {activeTab === 'Risks' && (
        <RiskRegister projectId={id!} />
      )}
    </div>
  );
}
