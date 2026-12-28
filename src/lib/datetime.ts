const PKT_TZ = 'Asia/Karachi';

/**
 * Parses Postgres DATE (YYYY-MM-DD) + TIME (HH:MM:SS) as Asia/Karachi (+05:00).
 */
export function parsePktEventDate(eventDate: string, eventTime: string): Date {
  const timePart = eventTime.slice(0, 5); // HH:MM
  return new Date(`${eventDate}T${timePart}:00+05:00`);
}

export function isEventUpcomingPkt(
  eventDate: string,
  eventTime: string
): boolean {
  return parsePktEventDate(eventDate, eventTime).getTime() >= Date.now();
}

export function getTicketDateParts(eventDate: string, eventTime: string) {
  const d = parsePktEventDate(eventDate, eventTime);

  const day = new Intl.DateTimeFormat('en-PK', {
    day: '2-digit',
    timeZone: PKT_TZ,
  }).format(d);

  const month = new Intl.DateTimeFormat('en-PK', {
    month: 'short',
    timeZone: PKT_TZ,
  })
    .format(d)
    .toUpperCase();

  const weekday = new Intl.DateTimeFormat('en-PK', {
    weekday: 'short',
    timeZone: PKT_TZ,
  }).format(d);

  const time = new Intl.DateTimeFormat('en-PK', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: PKT_TZ,
  }).format(d);

  const fullDate = new Intl.DateTimeFormat('en-PK', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: PKT_TZ,
  }).format(d);

  return { day, month, weekday, time, fullDate };
}

export function getTodayDateInputPkt(): string {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: PKT_TZ,
  }).format(new Date());
}

export function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Abhi';
  if (diffMin < 60) return `${diffMin}m pehle`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h pehle`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d pehle`;
  return new Intl.DateTimeFormat('en-PK', {
    day: 'numeric',
    month: 'short',
    timeZone: PKT_TZ,
  }).format(new Date(isoDate));
}
