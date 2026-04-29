import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import type {
  Project,
  ProjectWithPlan,
  CreateProjectPayload,
  UpdateProjectPayload,
  ProjectStatus,
} from '@creativeops/shared';

export const projectKeys = {
  all:    () => ['projects'] as const,
  list:   (status?: ProjectStatus) => ['projects', 'list', status] as const,
  detail: (id: string) => ['projects', id] as const,
  demo:   () => ['projects', 'demo'] as const,
};

export function useProjects(status?: ProjectStatus) {
  const path = status ? `/api/v1/projects?status=${status}` : '/api/v1/projects';
  return useQuery({
    queryKey: projectKeys.list(status),
    queryFn:  () => api.get<Project[]>(path),
  });
}

export function useProject(id: string) {
  return useQuery({
    queryKey: projectKeys.detail(id),
    queryFn:  () => api.get<ProjectWithPlan>(`/api/v1/projects/${id}`),
    enabled:  !!id,
  });
}

export function useDemoProject() {
  return useQuery({
    queryKey: projectKeys.demo(),
    queryFn:  () => api.get<ProjectWithPlan>('/api/v1/projects/demo'),
  });
}

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateProjectPayload) =>
      api.post<Project>('/api/v1/projects', payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: projectKeys.all() });
    },
  });
}

export function useUpdateProject(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateProjectPayload) =>
      api.put<Project>(`/api/v1/projects/${id}`, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: projectKeys.detail(id) });
      qc.invalidateQueries({ queryKey: projectKeys.all() });
    },
  });
}

export function useDeleteProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/api/v1/projects/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: projectKeys.all() });
    },
  });
}
