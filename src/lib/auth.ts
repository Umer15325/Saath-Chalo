import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { isAdminEmail, isSupabaseConfigured } from '@/lib/env';
import type { ProfileRow } from '@/lib/supabase/types';

export interface AuthContext {
  userId: string;
  email: string;
  profile: ProfileRow;
  isAdmin: boolean;
  unreadNotifications: number;
}

/**
 * Returns the verified Supabase user (via getUser(), never getSession()),
 * redirects to /login if unauthenticated, and to /onboarding if profile is incomplete.
 */
export async function requireProfile(): Promise<AuthContext> {
  if (!isSupabaseConfigured()) {
    redirect('/login');
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    redirect('/login');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle<ProfileRow>();

  if (!profile) {
    redirect('/onboarding');
  }

  const { count } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('recipient_id', user.id)
    .eq('is_read', false);

  const isAdmin =
    !profile.is_suspended &&
    (profile.role === 'admin' || isAdminEmail(user.email));

  return {
    userId: user.id,
    email: user.email,
    profile,
    isAdmin,
    unreadNotifications: count ?? 0,
  };
}

export async function requireAdmin(): Promise<AuthContext> {
  const ctx = await requireProfile();
  if (!ctx.isAdmin) {
    redirect('/');
  }
  return ctx;
}
