import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useProjects } from '../api/projects';
import { LinkButton } from '../components/ui/LinkButton';
import { Badge } from '../components/ui/Badge';
import { Spinner } from '../components/ui/Spinner';
// Note: Button not imported here — navigation uses LinkButton (renders as <a>) for correct semantics
import { formatDate } from '../lib/utils';
import type { ProjectStatus } from '@creativeops/shared';

const STATUS_FILTERS: { label: string; value: ProjectStatus | 'all' }[] = [
  { label: 'All',      value: 'all' },
  { label: 'Draft',    value: 'draft' },
  { label: 'Active',   value: 'active' },
  { label: 'Review',   value: 'review' },
  { label: 'Complete', value: 'complete' },
  { label: 'Archived', value: 'archived' },
];

const STATUS_COLOURS: Record<string, 'zinc' | 'brand' | 'amber' | 'green' | 'orange' | 'red'> = {
  draft:    'zinc',
  active:   'brand',
  review:   'amber',
  complete: 'green',
  archived: 'zinc',
};

export default function DashboardPage() {
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | undefined>(undefined);
  const { data: projects, isLoading, error } = useProjects(statusFilter);

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Projects</h1>
          <p className="text-sm text-zinc-500 mt-0.5">Manage your agency&apos;s project plans</p>
        </div>
        <LinkButton to="/projects/new" leftIcon={
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        }>
          New project
        </LinkButton>
      </div>

      {/* Stats strip — only when projects are loaded */}
      {!isLoading && projects && projects.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {[
            {
              label: 'Total projects',
              value: projects.length,
              colour: 'text-white',
            },
            {
              label: 'Active',
              value: projects.filter((p) => p.status === 'active').length,
              colour: 'text-brand-300',
            },
            {
              label: 'In review',
              value: projects.filter((p) => p.status === 'review').length,
              colour: 'text-amber-400',
            },
            {
              label: 'Complete',
              value: projects.filter((p) => p.status === 'complete').length,
              colour: 'text-emerald-400',
            },
          ].map(({ label, value, colour }) => (
            <div
              key={label}
              className="bg-surface-1 border border-surface-3 rounded-xl p-4"
            >
              <p className={`text-2xl font-bold ${colour}`}>{value}</p>
              <p className="text-xs text-zinc-500 mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Status filters */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setStatusFilter(f.value === 'all' ? undefined : f.value)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              (f.value === 'all' && !statusFilter) || f.value === statusFilter
                ? 'bg-brand-600/20 text-brand-300 border-brand-500/20'
                : 'text-zinc-500 border-surface-3 hover:text-zinc-300 hover:border-surface-4'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Content */}
      {isLoading && (
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      )}

      {error && (
        <div className="text-center py-20 text-red-400 text-sm">
          Failed to load projects. Please refresh.
        </div>
      )}

      {!isLoading && !error && projects?.length === 0 && (
        <div className="text-center py-20">
          <div className="w-16 h-16 rounded-2xl bg-surface-2 border border-surface-3 flex items-center justify-center mx-auto mb-4">
            <svg className="w-7 h-7 text-zinc-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
            </svg>
          </div>
          <p className="text-zinc-400 text-sm mb-4">No projects yet</p>
          <LinkButton to="/projects/new" size="sm">Create your first project</LinkButton>
        </div>
      )}

      {!isLoading && projects && projects.length > 0 && (
        <div className="grid gap-3">
          {projects.map((project) => (
            <Link
              key={project.id}
              to={`/projects/${project.id}`}
              className="block bg-surface-1 border border-surface-3 rounded-xl p-5 hover:border-surface-4 hover:bg-surface-2 transition-colors group"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-white text-sm group-hover:text-brand-300 transition-colors truncate">
                      {project.title}
                    </h3>
                    <Badge colour={STATUS_COLOURS[project.status] ?? 'zinc'}>
                      {project.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-zinc-500 line-clamp-1">{project.brief_text}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-xs text-zinc-500">{formatDate(project.deadline)}</p>
                  {project.brief_quality_score && (
                    <p className="text-xs text-brand-400 mt-0.5">
                      Quality {project.brief_quality_score}/100
                    </p>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
