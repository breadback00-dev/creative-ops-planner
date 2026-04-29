import { useState } from 'react';
import { useRisks, useUpdateRisk, useCreateRisk, useDeleteRisk } from '../../api/risks';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Spinner } from '../ui/Spinner';
import { cn } from '../../lib/utils';
import type { Risk, RiskSeverity, RiskStatus, CreateRiskPayload } from '@creativeops/shared';

// ── Severity config ──────────────────────────────────────────────────────────

const SEVERITY_COLOUR: Record<RiskSeverity, 'zinc' | 'amber' | 'orange' | 'red'> = {
  low:      'zinc',
  medium:   'amber',
  high:     'orange',
  critical: 'red',
};

const SEVERITY_ORDER: RiskSeverity[] = ['critical', 'high', 'medium', 'low'];

// ── Status cycle ─────────────────────────────────────────────────────────────

const STATUS_NEXT: Record<RiskStatus, RiskStatus> = {
  open:      'mitigated',
  mitigated: 'accepted',
  accepted:  'closed',
  closed:    'open',
};

const STATUS_COLOUR: Record<RiskStatus, string> = {
  open:      'text-red-400 bg-red-400/10 border-red-400/20',
  mitigated: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
  accepted:  'text-amber-400 bg-amber-400/10 border-amber-400/20',
  closed:    'text-zinc-400 bg-zinc-400/10 border-zinc-400/20',
};

// ── Add-risk form ─────────────────────────────────────────────────────────────

interface AddRiskFormProps {
  projectId: string;
  onDone: () => void;
}

function AddRiskForm({ projectId, onDone }: AddRiskFormProps) {
  const [title, setTitle]           = useState('');
  const [description, setDesc]      = useState('');
  const [severity, setSeverity]     = useState<RiskSeverity>('medium');
  const [mitigation, setMitigation] = useState('');
  const { mutate, isPending }       = useCreateRisk(projectId);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const payload: CreateRiskPayload = {
      title: title.trim(),
      description: description.trim() || undefined,
      severity,
      mitigation: mitigation.trim() || undefined,
    };
    mutate(payload, { onSuccess: onDone });
  }

  return (
    <form onSubmit={submit} className="bg-surface-2 border border-surface-3 rounded-xl p-4 space-y-3">
      <p className="text-sm font-medium text-white">Add risk</p>

      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Risk title"
        required
        className="w-full bg-surface-1 border border-surface-3 rounded-lg px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-brand-500"
      />

      <textarea
        value={description}
        onChange={(e) => setDesc(e.target.value)}
        placeholder="Description (optional)"
        rows={2}
        className="w-full bg-surface-1 border border-surface-3 rounded-lg px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-brand-500 resize-none"
      />

      <div className="flex gap-2 items-center">
        <label className="text-xs text-zinc-500 w-16 flex-shrink-0">Severity</label>
        <div className="flex gap-1.5">
          {SEVERITY_ORDER.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSeverity(s)}
              className={cn(
                'px-2.5 py-1 rounded-full text-xs font-medium border capitalize transition-colors',
                severity === s
                  ? s === 'critical' ? 'bg-red-500/20 text-red-300 border-red-400/40'
                  : s === 'high'     ? 'bg-orange-500/20 text-orange-300 border-orange-400/40'
                  : s === 'medium'   ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                  :                    'bg-zinc-500/20 text-zinc-300 border-zinc-400/40'
                  : 'text-zinc-500 border-zinc-700 hover:border-zinc-500',
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <textarea
        value={mitigation}
        onChange={(e) => setMitigation(e.target.value)}
        placeholder="Mitigation strategy (optional)"
        rows={2}
        className="w-full bg-surface-1 border border-surface-3 rounded-lg px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-brand-500 resize-none"
      />

      <div className="flex gap-2 justify-end">
        <Button type="button" variant="ghost" size="sm" onClick={onDone} disabled={isPending}>
          Cancel
        </Button>
        <Button type="submit" size="sm" isLoading={isPending} disabled={isPending || !title.trim()}>
          Add risk
        </Button>
      </div>
    </form>
  );
}

// ── Risk item ─────────────────────────────────────────────────────────────────

interface RiskItemProps {
  risk:      Risk;
  projectId: string;
}

function RiskItem({ risk, projectId }: RiskItemProps) {
  const [expanded, setExpanded]         = useState(false);
  const [editingMit, setEditingMit]     = useState(false);
  const [mitText, setMitText]           = useState(risk.mitigation ?? '');
  const { mutate: update, isPending }   = useUpdateRisk(projectId);
  const { mutate: remove, isPending: isDeleting } = useDeleteRisk(projectId);

  function cycleStatus() {
    update({ id: risk.id, payload: { status: STATUS_NEXT[risk.status] } });
  }

  function cycleSeverity() {
    const idx  = SEVERITY_ORDER.indexOf(risk.severity);
    const next = SEVERITY_ORDER[(idx + 1) % SEVERITY_ORDER.length];
    update({ id: risk.id, payload: { severity: next } });
  }

  function saveMitigation() {
    update({ id: risk.id, payload: { mitigation: mitText } });
    setEditingMit(false);
  }

  return (
    <div className="bg-surface-1 border border-surface-3 rounded-xl overflow-hidden">
      {/* Severity accent bar */}
      <div
        className={cn(
          'h-0.5',
          risk.severity === 'critical' ? 'bg-red-500'
          : risk.severity === 'high'   ? 'bg-orange-500'
          : risk.severity === 'medium' ? 'bg-amber-500'
          :                              'bg-zinc-600',
        )}
      />

      <div className="p-4">
        {/* Top row */}
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-medium text-white leading-snug">{risk.title}</h4>
            {risk.description && (
              <p className="text-xs text-zinc-500 mt-0.5 leading-relaxed">{risk.description}</p>
            )}
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Severity badge — click to cycle */}
            <button
              onClick={cycleSeverity}
              title="Click to change severity"
              disabled={isPending}
              className="focus:outline-none"
            >
              <Badge colour={SEVERITY_COLOUR[risk.severity]} className="capitalize cursor-pointer hover:opacity-70 transition-opacity">
                {risk.severity}
              </Badge>
            </button>

            {/* Status badge — click to cycle */}
            <button
              onClick={cycleStatus}
              title={`Click to mark as ${STATUS_NEXT[risk.status]}`}
              disabled={isPending}
              className="focus:outline-none"
            >
              <span
                className={cn(
                  'inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full border capitalize cursor-pointer hover:opacity-70 transition-opacity',
                  STATUS_COLOUR[risk.status],
                )}
              >
                {risk.status}
              </span>
            </button>

            {/* Expand */}
            <button
              onClick={() => setExpanded((v) => !v)}
              className="text-zinc-600 hover:text-zinc-400 transition-colors"
              title={expanded ? 'Collapse' : 'Expand mitigation'}
            >
              <svg
                className={cn('w-4 h-4 transition-transform', expanded && 'rotate-180')}
                fill="none" viewBox="0 0 24 24" stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </div>
        </div>

        {/* Expanded: mitigation */}
        {expanded && (
          <div className="mt-3 pt-3 border-t border-surface-3">
            <p className="text-xs text-zinc-500 mb-1.5 font-medium uppercase tracking-wide">Mitigation</p>

            {editingMit ? (
              <div className="space-y-2">
                <textarea
                  value={mitText}
                  onChange={(e) => setMitText(e.target.value)}
                  rows={3}
                  className="w-full bg-surface-2 border border-surface-3 rounded-lg px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-brand-500 resize-none"
                  placeholder="Describe how this risk will be mitigated…"
                />
                <div className="flex gap-2 justify-end">
                  <Button
                    type="button" variant="ghost" size="sm"
                    onClick={() => { setMitText(risk.mitigation ?? ''); setEditingMit(false); }}
                    disabled={isPending}
                  >
                    Cancel
                  </Button>
                  <Button size="sm" onClick={saveMitigation} isLoading={isPending}>
                    Save
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2">
                <p className="text-sm text-zinc-400 flex-1 leading-relaxed">
                  {risk.mitigation || <span className="text-zinc-600 italic">No mitigation defined.</span>}
                </p>
                <button
                  onClick={() => setEditingMit(true)}
                  className="text-zinc-600 hover:text-zinc-300 transition-colors flex-shrink-0"
                  title="Edit mitigation"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                </button>
              </div>
            )}

            {/* Delete */}
            <div className="mt-3 flex justify-end">
              <button
                onClick={() => remove(risk.id)}
                disabled={isDeleting}
                className="text-xs text-zinc-600 hover:text-red-400 transition-colors"
              >
                {isDeleting ? 'Removing…' : 'Remove risk'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface Props {
  projectId: string;
}

export function RiskRegister({ projectId }: Props) {
  const [showAddForm, setShowAddForm] = useState(false);
  const { data: risks, isLoading }    = useRisks(projectId);

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  const sorted = (risks ?? []).slice().sort((a, b) => {
    const si = SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity);
    return si !== 0 ? si : a.order_index - b.order_index;
  });

  const openCount      = sorted.filter((r) => r.status === 'open').length;
  const criticalCount  = sorted.filter((r) => r.severity === 'critical').length;

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <p className="text-sm text-zinc-400">
            <span className="text-white font-medium">{sorted.length}</span> risks
            {openCount > 0 && (
              <span className="text-red-400 ml-2">· {openCount} open</span>
            )}
            {criticalCount > 0 && (
              <span className="text-orange-400 ml-2">· {criticalCount} critical</span>
            )}
          </p>
        </div>
        <Button size="sm" variant="ghost" onClick={() => setShowAddForm((v) => !v)}
          leftIcon={
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          }
        >
          Add risk
        </Button>
      </div>

      {/* Add form */}
      {showAddForm && (
        <div className="mb-4">
          <AddRiskForm projectId={projectId} onDone={() => setShowAddForm(false)} />
        </div>
      )}

      {/* Empty state */}
      {sorted.length === 0 && !showAddForm && (
        <div className="text-center py-20">
          <div className="w-16 h-16 rounded-2xl bg-surface-2 border border-surface-3 flex items-center justify-center mx-auto mb-4">
            <svg className="w-7 h-7 text-zinc-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <p className="text-zinc-400 text-sm mb-1">No risks logged</p>
          <p className="text-zinc-600 text-xs mb-5">AI-generated risks appear here after plan generation, or add them manually.</p>
          <Button size="sm" onClick={() => setShowAddForm(true)}>Add a risk</Button>
        </div>
      )}

      {/* Risk list */}
      {sorted.length > 0 && (
        <div className="space-y-2">
          {sorted.map((risk) => (
            <RiskItem key={risk.id} risk={risk} projectId={projectId} />
          ))}
        </div>
      )}

      {/* Legend */}
      {sorted.length > 0 && (
        <p className="text-xs text-zinc-600 mt-4">
          Click a severity badge to change level · Click a status badge to cycle: open → mitigated → accepted → closed
        </p>
      )}
    </div>
  );
}
