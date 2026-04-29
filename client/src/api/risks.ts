import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import type { Risk, UpdateRiskPayload, CreateRiskPayload } from '@creativeops/shared';

export const riskKeys = {
  byProject: (projectId: string) => ['risks', projectId] as const,
};

export function useRisks(projectId: string) {
  return useQuery({
    queryKey: riskKeys.byProject(projectId),
    queryFn:  () => api.get<Risk[]>(`/api/v1/projects/${projectId}/risks`),
    enabled:  !!projectId,
  });
}

export function useCreateRisk(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateRiskPayload) =>
      api.post<Risk>(`/api/v1/projects/${projectId}/risks`, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: riskKeys.byProject(projectId) });
    },
  });
}

export function useUpdateRisk(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateRiskPayload }) =>
      api.put<Risk>(`/api/v1/risks/${id}`, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: riskKeys.byProject(projectId) });
    },
  });
}

export function useDeleteRisk(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (riskId: string) => api.delete<void>(`/api/v1/risks/${riskId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: riskKeys.byProject(projectId) });
    },
  });
}
