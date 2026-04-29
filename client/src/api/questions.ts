import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import type { Question, UpdateQuestionPayload } from '@creativeops/shared';

export const questionKeys = {
  byProject: (projectId: string) => ['questions', projectId] as const,
};

export function useQuestions(projectId: string) {
  return useQuery({
    queryKey: questionKeys.byProject(projectId),
    queryFn:  () => api.get<Question[]>(`/api/v1/projects/${projectId}/questions`),
    enabled:  !!projectId,
  });
}

export function useUpdateQuestion(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateQuestionPayload }) =>
      api.put<Question>(`/api/v1/questions/${id}`, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: questionKeys.byProject(projectId) });
    },
  });
}
