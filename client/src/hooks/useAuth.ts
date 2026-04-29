import { useState, useEffect } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { identifyUser, resetIdentity } from '../lib/posthog';
import type { Profile } from '@creativeops/shared';

interface AuthState {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isOnboarded: boolean;
}

export function useAuth(): AuthState {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const qc = useQueryClient();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setSessionLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      if (!newSession) {
        qc.clear();
        resetIdentity();
      }
    });

    return () => subscription.unsubscribe();
  }, [qc]);

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['profile', 'me'],
    queryFn:  async () => {
      const p = await api.get<Profile>('/api/v1/auth/me');
      // Identify user in PostHog once the profile is loaded
      if (p && session?.user?.id) {
        identifyUser(session.user.id, {
          email:     session.user.email,
          name:      p.full_name ?? undefined,
          job_title: p.job_title ?? undefined,
        });
      }
      return p;
    },
    enabled:  !!session,
    retry:    false,
  });

  return {
    user:            session?.user ?? null,
    session,
    profile:         profile ?? null,
    isLoading:       sessionLoading || (!!session && profileLoading),
    isAuthenticated: !!session,
    isOnboarded:     profile?.onboarded ?? false,
  };
}

export async function signOut() {
  await supabase.auth.signOut();
}
