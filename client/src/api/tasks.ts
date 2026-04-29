import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import type { Task, UpdateTaskPayload, ReorderTaskPayload } from '@creativeops/shared';
import { projectKeys } from './projects';

export const taskKeys = {
  byProject: (projectId: string) => ['tasks', projectId] as const,
};

export function useTasks(projectId: string) {
  return useQuery({
    queryKey: taskKeys.byProject(projectId),
    queryFn:  () => api.get<Task[]>(`/api/v1/projects/${projectId}/tasks`),
    enabled:  !!projectId,
  });
}

export function useUpdateTask(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateTaskPayload }) =>
      api.put<Task>(`/api/v1/tasks/${id}`, payload),
    onMutate: async ({ id, payload }) => {
      await qc.cancelQueries({ queryKey: taskKeys.byProject(projectId) });
      const previous = qc.getQueryData<Task[]>(taskKeys.byProject(projectId));
      qc.setQueryData<Task[]>(taskKeys.byProject(projectId), (old) =>
        old?.map((t) => (t.id === id ? { ...t, ...payload } : t)) ?? [],
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) {
        qc.setQueryData(taskKeys.byProject(projectId), ctx.previous);
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: taskKeys.byProject(projectId) });
    },
  });
}

export function useReorderTasks(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (updates: ReorderTaskPayload[]) =>
      api.patch<void>('/api/v1/tasks/reorder', updates),
    onMutate: async (updates) => {
      await qc.cancelQueries({ queryKey: taskKeys.byProject(projectId) });
      const previous = qc.getQueryData<Task[]>(taskKeys.byProject(projectId));
      qc.setQueryData<Task[]>(taskKeys.byProject(projectId), (old) => {
        if (!old) return [];
        const map = new Map(updates.map((u) => [u.id, u]));
        return old.map((t) => {
          const update = map.get(t.id);
          return update ? { ...t, status: update.status, order_index: update.order_index } : t;
        });
      });
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) {
        qc.setQueryData(taskKeys.byProject(projectId), ctx.previous);
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: taskKeys.byProject(projectId) });
      qc.invalidateQueries({ queryKey: projectKeys.detail(projectId) });
    },
  });
}

export function useDeleteTask(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (taskId: string) => api.delete<void>(`/api/v1/tasks/${taskId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: taskKeys.byProject(projectId) });
    },
  });
}
