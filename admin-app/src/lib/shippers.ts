import { format, isToday, isYesterday } from 'date-fns';

import type { PipTone } from '@/types/common';

const STATUS: Record<string, { label: string; tone: PipTone }> = {
  active: { label: 'Approved', tone: 'green' },
  pending: { label: 'Awaiting approval', tone: 'amber' },
  partial_pending: { label: 'Awaiting approval', tone: 'amber' },
  draft: { label: 'Draft', tone: 'muted' },
  rejected: { label: 'Rejected', tone: 'red' },
  suspended: { label: 'On Hold', tone: 'orange' },
};

export const shipperStatus = (status: string) =>
  STATUS[status] ?? { label: status, tone: 'muted' as PipTone };

/** "Today", "Yesterday", else "2 Aug" (with the year once it is not this one). */
export function formatDay(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  if (isToday(date)) return 'Today';
  if (isYesterday(date)) return 'Yesterday';
  return format(
    date,
    date.getFullYear() === new Date().getFullYear() ? 'd MMM' : 'd MMM yyyy'
  );
}

export const formatDateTime = (iso: string | null | undefined): string =>
  iso ? format(new Date(iso), 'd MMM yyyy, h:mm a') : '—';

/** "Kavera Polymers" -> "KP". */
export const shipperInitials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

/** "load_posting.created" -> "Load posting created". */
export function humaniseAction(action: string | null): string {
  if (!action) return 'Activity';
  const text = action.replace(/[._-]+/g, ' ').trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}
