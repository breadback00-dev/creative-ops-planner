import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import type {
  OrgWithMembers,
  CreateOrgPayload,
  InviteMemberPayload,
  UpdateMemberPayload,
} from '@creativeops/shared';

export const orgKeys = {
  current: () => ['org'] as const,
};

export function useOrg() {
  return useQuery({
    queryKey: orgKeys.current(),
    queryFn:  () => api.get<OrgWithMembers | null>('/api/v1/org'),
    retry:    false,
  });
}

export function useCreateOrg() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateOrgPayload) => api.post<OrgWithMembers>('/api/v1/org', payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: orgKeys.current() });
    },
  });
}

export function useInviteMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: InviteMemberPayload) =>
      api.post<void>('/api/v1/org/invite', payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: orgKeys.current() });
    },
  });
}

export function useUpdateMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, payload }: { userId: string; payload: UpdateMemberPayload }) =>
      api.put<void>(`/api/v1/org/members/${userId}`, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: orgKeys.current() });
    },
  });
}

export function useRemoveMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => api.delete<void>(`/api/v1/org/members/${userId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: orgKeys.current() });
    },
  });
}
