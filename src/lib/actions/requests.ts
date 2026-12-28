'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import {
  joinRequestSchema,
  mapDbErrorMessage,
  respondRequestSchema,
  uuidSchema,
} from '@/lib/validation';
import type { ActionState } from '@/lib/supabase/types';

export async function sendJoinRequestAction(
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

  const parsed = joinRequestSchema.safeParse({
    event_id: formData.get('event_id'),
    note: formData.get('note') ?? '',
  });

  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Request check karo.',
    };
  }

  // If the student previously cancelled, re-open that unique row; otherwise insert.
  const { data: existing } = await supabase
    .from('join_requests')
    .select('id, status')
    .eq('event_id', parsed.data.event_id)
    .eq('requester_id', user.id)
    .maybeSingle();

  let error = null;

  if (existing?.status === 'cancelled') {
    const res = await supabase
      .from('join_requests')
      .update({
        status: 'pending',
        note: parsed.data.note,
      })
      .eq('id', existing.id)
      .eq('requester_id', user.id);
    error = res.error;
  } else {
    const res = await supabase.from('join_requests').insert({
      event_id: parsed.data.event_id,
      requester_id: user.id,
      note: parsed.data.note,
    });
    error = res.error;
  }

  if (error) {
    return {
      status: 'error',
      message: mapDbErrorMessage(error),
    };
  }

  revalidatePath('/');
  revalidatePath(`/events/${parsed.data.event_id}`);
  revalidatePath('/my-requests');
  revalidatePath('/notifications');

  return {
    status: 'success',
    message: 'Join request bhej di! Host accept karega to WhatsApp khul jayega.',
  };
}

export async function cancelJoinRequestAction(
  requestId: string,
  eventId?: string
): Promise<ActionState> {
  const idParsed = uuidSchema.safeParse(requestId);
  if (!idParsed.success) {
    return { status: 'error', message: 'Invalid request ID.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { error } = await supabase
    .from('join_requests')
    .update({ status: 'cancelled' })
    .eq('id', idParsed.data)
    .eq('requester_id', user.id);

  if (error) {
    return {
      status: 'error',
      message: mapDbErrorMessage(error),
    };
  }

  revalidatePath('/');
  revalidatePath('/my-requests');
  if (eventId && uuidSchema.safeParse(eventId).success) {
    revalidatePath(`/events/${eventId}`);
  }

  return {
    status: 'success',
    message: 'Join request cancel ho gayi.',
  };
}

export async function respondToJoinRequestAction(
  requestId: string,
  decision: 'accepted' | 'rejected',
  eventId?: string
): Promise<ActionState> {
  const parsed = respondRequestSchema.safeParse({
    request_id: requestId,
    decision,
  });

  if (!parsed.success) {
    return { status: 'error', message: 'Invalid action.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Calls atomic Postgres RPC with row-level locking (FOR UPDATE) on event row
  const { error } = await supabase.rpc('respond_to_join_request', {
    p_request_id: parsed.data.request_id,
    p_decision: parsed.data.decision,
  });

  if (error) {
    return {
      status: 'error',
      message: mapDbErrorMessage(error),
    };
  }

  revalidatePath('/');
  revalidatePath('/my-events');
  revalidatePath('/my-requests');
  revalidatePath('/notifications');
  if (eventId && uuidSchema.safeParse(eventId).success) {
    revalidatePath(`/events/${eventId}`);
  }

  return {
    status: 'success',
    message:
      parsed.data.decision === 'accepted'
        ? 'Request accept ho gayi! WhatsApp chat ab open hai.'
        : 'Request reject kar di gayi.',
  };
}
