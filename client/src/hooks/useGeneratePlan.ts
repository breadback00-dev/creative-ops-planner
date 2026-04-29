import { useState, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { projectKeys } from '../api/projects';
import type { FullPlan } from '@creativeops/shared';
import toast from 'react-hot-toast';

const PROGRESS_MESSAGES = [
  'Analysing brief…',
  'Scoping phases…',
  'Building task list…',
  'Identifying risks…',
  'Finalising plan…',
];

export function useGeneratePlan(projectId: string) {
  const qc = useQueryClient();
  const [isGenerating, setIsGenerating] = useState(false);
  const [progressMessage, setProgressMessage] = useState('');
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const messageIndexRef = useRef(0);

  function startProgressCycle() {
    messageIndexRef.current = 0;
    setProgressMessage(PROGRESS_MESSAGES[0]);
    intervalRef.current = setInterval(() => {
      messageIndexRef.current = (messageIndexRef.current + 1) % PROGRESS_MESSAGES.length;
      setProgressMessage(PROGRESS_MESSAGES[messageIndexRef.current]);
    }, 2500);
  }

  function stopProgressCycle() {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setProgressMessage('');
  }

  async function generate(): Promise<FullPlan | null> {
    setIsGenerating(true);
    startProgressCycle();
    try {
      const plan = await api.post<FullPlan>(`/api/v1/projects/${projectId}/generate`);
      await qc.invalidateQueries({ queryKey: projectKeys.detail(projectId) });
      await qc.invalidateQueries({ queryKey: projectKeys.all() });
      toast.success('Plan generated');
      return plan;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Plan generation failed';
      toast.error(msg);
      return null;
    } finally {
      stopProgressCycle();
      setIsGenerating(false);
    }
  }

  return { generate, isGenerating, progressMessage };
}
