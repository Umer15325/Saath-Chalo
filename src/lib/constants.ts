export const NED_DEPARTMENTS = [
  { code: 'CIS', label: 'Computer & Information Systems (CIS)' },
  { code: 'CS', label: 'Computer Science & IT (CSIT)' },
  { code: 'SE', label: 'Software Engineering (SE)' },
  { code: 'EE', label: 'Electrical Engineering (EE)' },
  { code: 'ME', label: 'Mechanical Engineering (ME)' },
  { code: 'CE', label: 'Civil Engineering (CE)' },
  { code: 'TE', label: 'Telecommunications Engineering (TE)' },
  { code: 'EL', label: 'Electronic Engineering (EL)' },
  { code: 'BC', label: 'Biomedical Engineering (BC)' },
  { code: 'IM', label: 'Industrial & Manufacturing (IM)' },
  { code: 'MM', label: 'Metallurgical Engineering (MM)' },
  { code: 'CH', label: 'Chemical Engineering (CH)' },
  { code: 'PP', label: 'Polymer & Petrochemical (PP)' },
  { code: 'PE', label: 'Petroleum Engineering (PE)' },
  { code: 'FD', label: 'Food Engineering (FD)' },
  { code: 'EN', label: 'Environmental Engineering (EN)' },
  { code: 'AR', label: 'Architecture & Planning (AR)' },
  { code: 'AP', label: 'Applied Physics (AP)' },
  { code: 'MS', label: 'Materials Engineering (MS)' },
  { code: 'MT', label: 'Automotive / Mechatronics (MT)' },
  { code: 'OTHER', label: 'Other NED Department' },
] as const;

export type DepartmentCode = (typeof NED_DEPARTMENTS)[number]['code'];

export const DEPARTMENT_CODES = NED_DEPARTMENTS.map((d) => d.code) as [
  DepartmentCode,
  ...DepartmentCode[],
];

export const EVENT_CATEGORIES = [
  { id: 'qawali', label: 'Qawali', shortLabel: 'Qawali', accent: 'marigold' },
  { id: 'tech_talk', label: 'Tech Talk', shortLabel: 'Tech Talk', accent: 'emerald' },
  { id: 'sports', label: 'Sports', shortLabel: 'Sports', accent: 'emerald' },
  { id: 'society', label: 'Society Event', shortLabel: 'Society', accent: 'marigold' },
  { id: 'workshop', label: 'Workshop', shortLabel: 'Workshop', accent: 'emerald' },
  { id: 'other', label: 'Campus Hangout', shortLabel: 'Other', accent: 'neutral' },
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number]['id'];

export const CATEGORY_IDS = EVENT_CATEGORIES.map((c) => c.id) as [
  EventCategory,
  ...EventCategory[],
];

export function getCategoryLabel(category: string): string {
  return EVENT_CATEGORIES.find((c) => c.id === category)?.label ?? 'Event';
}

export function getDepartmentShort(code: string): string {
  return NED_DEPARTMENTS.find((d) => d.code === code)?.code ?? code;
}

export const REPORT_REASONS = [
  { id: 'spam', label: 'Spam ya repeated post' },
  { id: 'harassment', label: 'Harassment / bad behavior' },
  { id: 'fake_event', label: 'Fake ya misleading event' },
  { id: 'inappropriate', label: 'Inappropriate content' },
  { id: 'other', label: 'Koi aur masla' },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]['id'];
export const REPORT_REASON_IDS = REPORT_REASONS.map((r) => r.id) as [
  ReportReason,
  ...ReportReason[],
];

export const BATCH_YEARS = Array.from({ length: 15 }, (_, i) => 2018 + i);
