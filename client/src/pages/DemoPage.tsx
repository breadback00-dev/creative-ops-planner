import { Link } from 'react-router-dom';
import { useDemoProject } from '../api/projects';
import { Spinner } from '../components/ui/Spinner';
import { LinkButton } from '../components/ui/LinkButton';

export default function DemoPage() {
  const { data: project, isLoading, error } = useDemoProject();

  return (
    <div className="min-h-screen bg-surface-0">
      {/* Demo banner */}
      <div className="bg-brand-600/20 border-b border-brand-500/20 px-4 py-2">
        <p className="text-center text-xs text-brand-300">
          You&apos;re viewing a demo.{' '}
          <Link to="/signup" className="font-semibold underline underline-offset-2">
            Create a free account
          </Link>{' '}
          to generate your own plans.
        </p>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-10">
        <div className="flex items-center gap-2.5 mb-8">
          <div className="w-7 h-7 rounded-lg bg-brand-600 flex items-center justify-center">
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <span className="font-bold text-white text-base">CreativeOps</span>
        </div>

        {isLoading && <div className="flex justify-center py-20"><Spinner size="lg" /></div>}

        {error && (
          <div className="text-center py-20 text-zinc-400 text-sm">
            Demo unavailable right now.
          </div>
        )}

        {project && (
          <div>
            <h1 className="text-2xl font-bold text-white mb-1">{project.title}</h1>
            <p className="text-zinc-500 text-sm mb-8">Demo project — read only</p>
            <div className="text-zinc-500 text-sm text-center py-20 bg-surface-1 border border-surface-3 rounded-2xl">
              Full demo plan view — Phase 2
            </div>
          </div>
        )}

        <div className="mt-10 text-center">
          <LinkButton to="/signup">
            Start for free
          </LinkButton>
        </div>
      </div>
    </div>
  );
}
