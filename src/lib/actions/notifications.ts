'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { uuidSchema } from '@/lib/validation';
import type { ActionState } from '@/lib/supabase/types';

export async function markNotificationReadAction(
  notificationId: string
): Promise<ActionState> {
  const parsed = uuidSchema.safeParse(notificationId);
  if (!parsed.success) {
    return { status: 'error', message: 'Invalid notification ID.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', parsed.data)
    .eq('recipient_id', user.id);

  if (error) {
    return { status: 'error', message: 'Notification update nahi ho saki.' };
  }

  revalidatePath('/notifications');
  revalidatePath('/', 'layout');
  return { status: 'success' };
}

export async function markAllNotificationsReadAction(): Promise<ActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('recipient_id', user.id)
    .eq('is_read', false);

  if (error) {
    return { status: 'error', message: 'Notifications update nahi ho sakin.' };
  }

  revalidatePath('/notifications');
  revalidatePath('/', 'layout');
  return {
    status: 'success',
    message: 'Saari notifications read mark ho gayin.',
  };
}
