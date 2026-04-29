import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCreateProject } from '../api/projects';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import toast from 'react-hot-toast';
import { DELIVERABLE_TYPES } from '../lib/constants';
import type { DeliverableType } from '@creativeops/shared';

export default function NewProjectPage() {
  const navigate = useNavigate();
  const createProject = useCreateProject();

  const [title, setTitle]             = useState('');
  const [briefText, setBriefText]     = useState('');
  const [deadline, setDeadline]       = useState('');
  const [budget, setBudget]           = useState('');
  const [teamSize, setTeamSize]       = useState('');
  const [deliverableType, setDeliverableType] = useState<DeliverableType | ''>('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const project = await createProject.mutateAsync({
        title,
        brief_text: briefText,
        ...(deadline && { deadline }),
        ...(budget && { budget: parseFloat(budget) }),
        ...(teamSize && { team_size: parseInt(teamSize, 10) }),
        ...(deliverableType && { deliverable_type: deliverableType }),
      });
      toast.success('Project created — generating plan…');
      navigate(`/projects/${project.id}?generate=1`);
    } catch {
      toast.error('Failed to create project');
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">New project</h1>
        <p className="text-sm text-zinc-500 mt-0.5">Paste your client brief and we&apos;ll build the plan</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-surface-1 border border-surface-3 rounded-2xl p-6 space-y-4">
          <Input
            label="Project title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Brand refresh for Meridian Studio"
            required
          />

          <Textarea
            label="Client brief"
            value={briefText}
            onChange={(e) => setBriefText(e.target.value)}
            placeholder="Paste the full client brief here. The more detail you provide, the better the AI-generated plan will be…"
            required
            rows={8}
            hint="Include goals, target audience, deliverables, and any constraints"
          />
        </div>

        <div className="bg-surface-1 border border-surface-3 rounded-2xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-white">Project context</h2>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Deadline"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
            <Input
              label="Budget (£)"
              type="number"
              min="0"
              step="100"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="25000"
            />
            <Input
              label="Team size"
              type="number"
              min="1"
              max="50"
              value={teamSize}
              onChange={(e) => setTeamSize(e.target.value)}
              placeholder="6"
            />
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-zinc-300">Deliverable type</label>
              <select
                value={deliverableType}
                onChange={(e) => setDeliverableType(e.target.value as DeliverableType)}
                className="w-full px-3 py-2 text-sm bg-surface-2 border border-surface-4 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="">Select type…</option>
                {DELIVERABLE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="flex gap-3 justify-end">
          <Button type="button" variant="ghost" onClick={() => navigate('/dashboard')}>
            Cancel
          </Button>
          <Button type="submit" isLoading={createProject.isPending}>
            Create project
          </Button>
        </div>
      </form>
    </div>
  );
}
