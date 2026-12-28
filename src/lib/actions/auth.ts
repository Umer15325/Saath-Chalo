'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import {
  getAllowedEmailConfig,
  getAppUrl,
  isAdminEmail,
  isEmailDomainAllowed,
  isSupabaseConfigured,
} from '@/lib/env';
import {
  emailSchema,
  mapDbErrorMessage,
  otpSchema,
  profileSchema,
} from '@/lib/validation';
import type { ActionState } from '@/lib/supabase/types';
import { createClient as createSupabaseAdmin } from '@supabase/supabase-js';

export async function sendLoginOtpAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!isSupabaseConfigured()) {
    return {
      status: 'error',
      message: 'Supabase keys set nahi hain. .env.local mein keys add karo.',
    };
  }

  const parsed = emailSchema.safeParse(formData.get('email'));
  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Valid email likho.',
      fieldErrors: { email: parsed.error.issues[0]?.message ?? 'Invalid email' },
    };
  }

  const email = parsed.data;
  if (!isEmailDomainAllowed(email)) {
    const { primaryDomain, devOverrideEnabled } = getAllowedEmailConfig();
    const message = devOverrideEnabled
      ? `Sirf ${primaryDomain} (ya dev test domains) allowed hain.`
      : `Sirf ${primaryDomain} email se sign up allowed hai.`;
    return {
      status: 'error',
      message,
      fieldErrors: { email: message },
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: true,
      emailRedirectTo: `${getAppUrl()}/auth/callback`,
    },
  });

  if (error) {
    return {
      status: 'error',
      message:
        error.status === 429
          ? 'Bahut zyada login emails bhej chuke hain. 1 minute ruk ke try karo.'
          : 'Verification email nahi ja saki. Email check kar ke dobara try karo.',
    };
  }

  return {
    status: 'success',
    message: `Hum ne ${email} par magic link aur 6-digit code bhej diya hai. Inbox ya Spam check karo!`,
  };
}

export async function verifyLoginOtpAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!isSupabaseConfigured()) {
    return {
      status: 'error',
      message: 'Supabase configure nahi hai.',
    };
  }

  const emailParsed = emailSchema.safeParse(formData.get('email'));
  const tokenParsed = otpSchema.safeParse(formData.get('token'));

  if (!emailParsed.success || !tokenParsed.success) {
    return {
      status: 'error',
      message: tokenParsed.success
        ? 'Valid email likho.'
        : '6-digit verification code theek likho.',
    };
  }

  if (!isEmailDomainAllowed(emailParsed.data)) {
    return {
      status: 'error',
      message: 'Yeh email domain allowed nahi hai.',
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({
    email: emailParsed.data,
    token: tokenParsed.data,
    type: 'email',
  });

  if (error || !data.user) {
    return {
      status: 'error',
      message: 'Code ghalat ya expire ho gaya hai. Dobara code mangwao.',
    };
  }

  const { data: existingProfile } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', data.user.id)
    .maybeSingle();

  if (existingProfile) {
    redirect('/');
  }

  redirect('/onboarding');
}

/**
 * Optionally promotes a verified ADMIN_EMAILS match in profiles.role
 * when SUPABASE_SERVICE_ROLE_KEY is configured on the server.
 */
async function maybeSyncEnvAdminRole(userId: string, email: string) {
  if (!isAdminEmail(email)) return;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!serviceKey || !url) return;

  try {
    const adminClient = createSupabaseAdmin(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    await adminClient
      .from('profiles')
      .update({ role: 'admin' })
      .eq('id', userId);
  } catch {
    // Non-fatal: server-side ADMIN_EMAILS check still grants console access
  }
}

export async function saveProfileAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    redirect('/login');
  }

  const raw = {
    full_name: formData.get('full_name'),
    department: formData.get('department'),
    batch_year: formData.get('batch_year'),
    whatsapp_number: formData.get('whatsapp_number'),
  };

  const parsed = profileSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'form');
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Form fields check karo.',
      fieldErrors,
    };
  }

  const { error: profileError } = await supabase.from('profiles').upsert(
    {
      id: user.id,
      email: user.email,
      full_name: parsed.data.full_name,
      department: parsed.data.department,
      batch_year: parsed.data.batch_year,
    },
    { onConflict: 'id' }
  );

  if (profileError) {
    return {
      status: 'error',
      message: mapDbErrorMessage(profileError),
    };
  }

  const { error: contactError } = await supabase
    .from('profile_contacts')
    .upsert(
      {
        user_id: user.id,
        whatsapp_number: parsed.data.whatsapp_number,
      },
      { onConflict: 'user_id' }
    );

  if (contactError) {
    return {
      status: 'error',
      message: mapDbErrorMessage(contactError),
    };
  }

  await maybeSyncEnvAdminRole(user.id, user.email);

  const intent = String(formData.get('intent') ?? 'update');
  revalidatePath('/', 'layout');
  revalidatePath('/profile');

  if (intent === 'onboarding') {
    redirect('/');
  }

  return {
    status: 'success',
    message: 'Profile aur WhatsApp number save ho gaya!',
  };
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}
