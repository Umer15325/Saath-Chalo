import { MessageCircle } from 'lucide-react';
import {
  buildWhatsAppChatUrl,
  formatPakistaniWhatsApp,
} from '@/lib/phone';

export function WhatsAppButton({
  phoneE164,
  eventTitle,
  label = 'WhatsApp pe Chat Karo',
  compact = false,
}: {
  phoneE164: string;
  eventTitle?: string;
  label?: string;
  compact?: boolean;
}) {
  const url = buildWhatsAppChatUrl(phoneE164, eventTitle);
  if (!url) return null;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-emerald font-semibold text-white transition-colors hover:bg-emerald-hover whitespace-nowrap shrink-0 ${
        compact ? 'min-h-[40px] px-3.5 text-xs' : 'min-h-[44px] px-4 text-sm'
      }`}
    >
      <MessageCircle className="h-4 w-4" aria-hidden="true" />
      <span>{label}</span>
      {!compact && (
        <span className="font-mono text-xs opacity-90 tabular-nums hidden sm:inline">
          ({formatPakistaniWhatsApp(phoneE164)})
        </span>
      )}
    </a>
  );
}
