'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { eventSchema, mapDbErrorMessage, uuidSchema } from '@/lib/validation';
import type { ActionState } from '@/lib/supabase/types';

function extractEventPayload(formData: FormData) {
  return {
    title: formData.get('title'),
    category: formData.get('category'),
    event_date: formData.get('event_date'),
    event_time: formData.get('event_time'),
    venue: formData.get('venue'),
    description: formData.get('description'),
    max_group_size: formData.get('max_group_size'),
  };
}

function toFieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}

export async function createEventAction(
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

  const parsed = eventSchema.safeParse(extractEventPayload(formData));
  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Event details check karo.',
      fieldErrors: toFieldErrors(parsed.error.issues),
    };
  }

  const { data, error } = await supabase
    .from('events')
    .insert({
      host_id: user.id,
      title: parsed.data.title,
      category: parsed.data.category,
      event_date: parsed.data.event_date,
      event_time: parsed.data.event_time.slice(0, 5),
      venue: parsed.data.venue,
      description: parsed.data.description,
      max_group_size: parsed.data.max_group_size,
    })
    .select('id')
    .single();

  if (error || !data) {
    return {
      status: 'error',
      message: mapDbErrorMessage(error),
    };
  }

  revalidatePath('/');
  revalidatePath('/my-events');
  redirect(`/events/${data.id}`);
}

export async function updateEventAction(
  eventId: string,
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const idParsed = uuidSchema.safeParse(eventId);
  if (!idParsed.success) {
    return { status: 'error', message: 'Invalid event ID.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const parsed = eventSchema.safeParse(extractEventPayload(formData));
  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Event details check karo.',
      fieldErrors: toFieldErrors(parsed.error.issues),
    };
  }

  const { error } = await supabase
    .from('events')
    .update({
      title: parsed.data.title,
      category: parsed.data.category,
      event_date: parsed.data.event_date,
      event_time: parsed.data.event_time.slice(0, 5),
      venue: parsed.data.venue,
      description: parsed.data.description,
      max_group_size: parsed.data.max_group_size,
    })
    .eq('id', idParsed.data)
    .eq('host_id', user.id);

  if (error) {
    return {
      status: 'error',
      message: mapDbErrorMessage(error),
    };
  }

  revalidatePath('/');
  revalidatePath('/my-events');
  revalidatePath(`/events/${idParsed.data}`);
  redirect(`/events/${idParsed.data}`);
}

export async function deleteEventAction(eventId: string): Promise<ActionState> {
  const idParsed = uuidSchema.safeParse(eventId);
  if (!idParsed.success) {
    return { status: 'error', message: 'Invalid event ID.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { error } = await supabase
    .from('events')
    .delete()
    .eq('id', idParsed.data)
    .eq('host_id', user.id);

  if (error) {
    return {
      status: 'error',
      message: mapDbErrorMessage(error),
    };
  }

  revalidatePath('/');
  revalidatePath('/my-events');
  revalidatePath('/my-requests');
  redirect('/my-events');
}
