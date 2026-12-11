import type {
  LoadUpdateTone,
  TimelineState,
} from '@/types/components/all-loads';

export const LOAD_DETAIL_COPY = {
  movement: 'Movement',
  money: 'Money',
  contacts: 'Contacts',
  latest: 'Latest',
  call: 'Call',
} as const;

export const TIMELINE_DOT_CLASSES: Record<TimelineState, string> = {
  done: 'bg-success',
  current: 'border-2 border-primary bg-card',
  overdue: 'bg-error',
  upcoming: 'bg-muted-foreground/30',
};

export const TIMELINE_LABEL_CLASSES: Record<TimelineState, string> = {
  done: 'text-foreground',
  current: 'text-primary',
  overdue: 'text-error',
  upcoming: 'text-muted-foreground',
};

export const UPDATE_DOT_CLASSES: Record<LoadUpdateTone, string> = {
  primary: 'bg-primary',
  warning: 'bg-warning',
  success: 'bg-success',
};
