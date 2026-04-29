import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import toast from 'react-hot-toast';
import type { OnboardPayload } from '@creativeops/shared';

export default function OnboardingPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [fullName, setFullName]     = useState('');
  const [jobTitle, setJobTitle]     = useState('');
  const [consented, setConsented]   = useState(false);
  const [loading, setLoading]       = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!consented) return;
    setLoading(true);
    try {
      const payload: OnboardPayload = { full_name: fullName, job_title: jobTitle };
      await api.post('/api/v1/auth/onboard', payload);
      qc.invalidateQueries({ queryKey: ['profile', 'me'] });
      navigate('/dashboard');
    } catch {
      toast.error('Failed to save profile. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface-0 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center justify-center gap-2.5 mb-8">
          <div className="w-8 h-8 rounded-xl bg-brand-600 flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <span className="font-bold text-white text-lg tracking-tight">CreativeOps</span>
        </div>

        <div className="bg-surface-1 border border-surface-3 rounded-2xl p-8">
          <h1 className="text-xl font-semibold text-white mb-1">Almost there</h1>
          <p className="text-sm text-zinc-500 mb-6">Tell us a bit about yourself</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Your name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Alex Chen"
              required
            />
            <Input
              label="Job title"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="Creative Director"
              required
            />

            {/* Privacy consent */}
            <label className="flex items-start gap-3 cursor-pointer group mt-2">
              <input
                type="checkbox"
                checked={consented}
                onChange={(e) => setConsented(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-surface-3 bg-surface-2 text-brand-600 focus:ring-brand-500 focus:ring-offset-0 cursor-pointer"
              />
              <span className="text-xs text-zinc-400 leading-relaxed">
                I have read and agree to the{' '}
                <a
                  href="/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand-400 hover:text-brand-300 underline"
                  onClick={(e) => e.stopPropagation()}
                >
                  Privacy Policy &amp; Beta Terms
                </a>
                . I understand that my brief text is processed by Anthropic to generate plans and is not
                used to train AI models.
              </span>
            </label>

            <Button
              type="submit"
              className="w-full mt-2"
              isLoading={loading}
              disabled={!consented || !fullName.trim() || !jobTitle.trim()}
            >
              Get started
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
