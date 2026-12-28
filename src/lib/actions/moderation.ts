'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/auth';
import { mapDbErrorMessage, reportSchema, uuidSchema } from '@/lib/validation';
import type { ActionState } from '@/lib/supabase/types';

export async function submitReportAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const parsed = reportSchema.safeParse({
    target_type: formData.get('target_type'),
    target_id: formData.get('target_id'),
    reason: formData.get('reason'),
    details: formData.get('details') ?? '',
  });

  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Report details check karo.',
    };
  }

  const isEventReport = parsed.data.target_type === 'event';
  const payload = {
    reporter_id: user.id,
    target_type: parsed.data.target_type,
    target_event_id: isEventReport ? parsed.data.target_id : null,
    target_user_id: isEventReport ? null : parsed.data.target_id,
    reason: parsed.data.reason,
    details: parsed.data.details,
  };

  const { error } = await supabase.from('reports').insert(payload);
  if (error) {
    return { status: 'error', message: mapDbErrorMessage(error) };
  }

  revalidatePath('/admin');
  return {
    status: 'success',
    message: 'Shukriya! Report admin team ko mil gayi hai.',
  };
}

export async function blockUserAction(targetUserId: string): Promise<ActionState> {
  const parsed = uuidSchema.safeParse(targetUserId);
  if (!parsed.success) {
    return { status: 'error', message: 'Invalid user ID.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  if (parsed.data === user.id) {
    return { status: 'error', message: 'Khud ko block nahi kar sakte.' };
  }

  const { error } = await supabase.from('blocks').insert({
    blocker_id: user.id,
    blocked_id: parsed.data,
  });

  if (error && error.code !== '23505') {
    return { status: 'error', message: mapDbErrorMessage(error) };
  }

  revalidatePath('/');
  revalidatePath('/my-requests');
  revalidatePath('/my-events');
  revalidatePath('/profile');

  return {
    status: 'success',
    message: 'User block ho gaya. Ab aap dono ke events aur numbers hidden hain.',
  };
}

export async function unblockUserAction(targetUserId: string): Promise<ActionState> {
  const parsed = uuidSchema.safeParse(targetUserId);
  if (!parsed.success) {
    return { status: 'error', message: 'Invalid user ID.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { error } = await supabase
    .from('blocks')
    .delete()
    .eq('blocker_id', user.id)
    .eq('blocked_id', parsed.data);

  if (error) {
    return { status: 'error', message: mapDbErrorMessage(error) };
  }

  revalidatePath('/');
  revalidatePath('/profile');
  return {
    status: 'success',
    message: 'User unblock ho gaya.',
  };
}

export async function adminUpdateReportStatusAction(
  reportId: string,
  status: 'resolved' | 'dismissed'
): Promise<ActionState> {
  const parsed = uuidSchema.safeParse(reportId);
  if (!parsed.success) {
    return { status: 'error', message: 'Invalid report ID.' };
  }

  const ctx = await requireAdmin();
  const supabase = await createClient();

  const { error } = await supabase
    .from('reports')
    .update({
      status,
      reviewed_by: ctx.userId,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', parsed.data);

  if (error) {
    return { status: 'error', message: mapDbErrorMessage(error) };
  }

  revalidatePath('/admin');
  return {
    status: 'success',
    message:
      status === 'resolved'
        ? 'Report resolved mark ho gayi.'
        : 'Report dismiss kar di gayi.',
  };
}

export async function adminSetEventStatusAction(
  eventId: string,
  nextStatus: 'active' | 'removed'
): Promise<ActionState> {
  const parsed = uuidSchema.safeParse(eventId);
  if (!parsed.success) {
    return { status: 'error', message: 'Invalid event ID.' };
  }

  await requireAdmin();
  const supabase = await createClient();

  const { error } = await supabase
    .from('events')
    .update({ status: nextStatus })
    .eq('id', parsed.data);

  if (error) {
    return { status: 'error', message: mapDbErrorMessage(error) };
  }

  revalidatePath('/');
  revalidatePath('/admin');
  revalidatePath(`/events/${parsed.data}`);
  return {
    status: 'success',
    message:
      nextStatus === 'removed'
        ? 'Event feed se remove kar diya gaya.'
        : 'Event wapas active kar diya gaya.',
  };
}

export async function adminSetUserSuspendedAction(
  targetUserId: string,
  isSuspended: boolean
): Promise<ActionState> {
  const parsed = uuidSchema.safeParse(targetUserId);
  if (!parsed.success) {
    return { status: 'error', message: 'Invalid user ID.' };
  }

  const ctx = await requireAdmin();
  if (parsed.data === ctx.userId) {
    return { status: 'error', message: 'Apna admin account suspend nahi kar sakte.' };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from('profiles')
    .update({ is_suspended: isSuspended })
    .eq('id', parsed.data);

  if (error) {
    return { status: 'error', message: mapDbErrorMessage(error) };
  }

  revalidatePath('/');
  revalidatePath('/admin');
  return {
    status: 'success',
    message: isSuspended
      ? 'Account suspend kar diya gaya.'
      : 'Account dubara active kar diya gaya.',
  };
}
