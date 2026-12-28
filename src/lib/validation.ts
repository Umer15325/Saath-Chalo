import { z } from 'zod';
import {
  CATEGORY_IDS,
  DEPARTMENT_CODES,
  REPORT_REASON_IDS,
} from '@/lib/constants';
import { normalizePakistaniWhatsApp } from '@/lib/phone';
import { isEventUpcomingPkt } from '@/lib/datetime';

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Valid email address likho.');

export const otpSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, '6-digit verification code likho.');

export const profileSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, 'Naam kam az kam 2 letters ka hona chahiye.')
    .max(80, 'Naam 80 letters se chhota rakho.'),
  department: z.enum(DEPARTMENT_CODES, {
    message: 'Apna NED department select karo.',
  }),
  batch_year: z.coerce
    .number()
    .int()
    .min(2018, 'Batch year 2018 se 2032 ke darmiyan honi chahiye.')
    .max(2032, 'Batch year 2018 se 2032 ke darmiyan honi chahiye.'),
  whatsapp_number: z
    .string()
    .trim()
    .transform((val) => normalizePakistaniWhatsApp(val))
    .refine(
      (val): val is string => val !== null,
      'Valid Pakistani WhatsApp number likho (e.g. 0300-1234567).'
    ),
});

export const eventSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(4, 'Title kam az kam 4 characters ka hona chahiye.')
      .max(100, 'Title 100 characters se chhota rakho.'),
    category: z.enum(CATEGORY_IDS, {
      message: 'Event category select karo.',
    }),
    event_date: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Valid date select karo.'),
    event_time: z
      .string()
      .trim()
      .regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Valid time select karo.'),
    venue: z
      .string()
      .trim()
      .min(3, 'Venue ka naam likho (e.g. Main Auditorium).')
      .max(120, 'Venue 120 characters se chhota rakho.'),
    description: z
      .string()
      .trim()
      .min(10, 'Thori detail likho (kam az kam 10 characters).')
      .max(1000, 'Description 1000 characters se chhoti rakho.'),
    max_group_size: z
      .union([z.string(), z.number(), z.null(), z.undefined()])
      .transform((val) => {
        if (val === null || val === undefined || String(val).trim() === '') {
          return null;
        }
        return Number(val);
      })
      .refine(
        (val) =>
          val === null || (Number.isInteger(val) && val >= 1 && val <= 50),
        'Group size 1 se 50 ke darmiyan rakho ya khali chhor do.'
      ),
  })
  .refine(
    (data) => isEventUpcomingPkt(data.event_date, data.event_time),
    {
      message: 'Event ki date aur time future (PKT) mein honi chahiye.',
      path: ['event_date'],
    }
  );

export const uuidSchema = z.string().uuid('Invalid ID.');

export const joinRequestSchema = z.object({
  event_id: uuidSchema,
  note: z
    .string()
    .trim()
    .max(280, 'Message 280 characters se chhota rakho.')
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
});

export const respondRequestSchema = z.object({
  request_id: uuidSchema,
  decision: z.enum(['accepted', 'rejected']),
});

export const reportSchema = z.object({
  target_type: z.enum(['event', 'user']),
  target_id: uuidSchema,
  reason: z.enum(REPORT_REASON_IDS, {
    message: 'Report ki wajah select karo.',
  }),
  details: z
    .string()
    .trim()
    .max(500, 'Details 500 characters se chhoti rakho.')
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
});

export function mapDbErrorMessage(error: { message?: string; code?: string } | null): string {
  const msg = error?.message || '';
  if (msg.includes('RATE_LIMIT_EXCEEDED:create_event')) {
    return 'Aap aaj ke 5 events post kar chuke hain. Kal dobara try karo.';
  }
  if (msg.includes('RATE_LIMIT_EXCEEDED:join_request')) {
    return 'Bahut zyada join requests bhej di hain. Thori der baad try karo.';
  }
  if (msg.includes('RATE_LIMIT_EXCEEDED:report')) {
    return 'Report limit poori ho gayi hai. Thori der baad try karo.';
  }
  if (msg.includes('EVENT_FULL')) {
    return 'Yeh event ab full ho chuka hai — maximum group size poori hai.';
  }
  if (msg.includes('CANNOT_JOIN_OWN_EVENT')) {
    return 'Apne hi event pe join request nahi bhej sakte.';
  }
  if (msg.includes('EVENT_ALREADY_STARTED') || msg.includes('EVENT_MUST_BE_UPCOMING')) {
    return 'Yeh event start ho chuka hai ya guzar gaya hai.';
  }
  if (msg.includes('USER_BLOCKED')) {
    return 'Is user ke saath interaction allowed nahi hai.';
  }
  if (msg.includes('ACCOUNT_SUSPENDED')) {
    return 'Aapka account filhaal suspend hai. Admin se rabta karo.';
  }
  if (msg.includes('REQUEST_ALREADY_HANDLED')) {
    return 'Yeh request pehle hi process ho chuki hai.';
  }
  if (msg.includes('EVENT_REMOVED_BY_ADMIN')) {
    return 'Admin ne yeh event remove kar diya hai.';
  }
  if (error?.code === '23505') {
    return 'Aap pehle hi is event pe request bhej chuke hain.';
  }
  return 'Kuch masla aa gaya hai. Please thori der baad dobara try karo.';
}
