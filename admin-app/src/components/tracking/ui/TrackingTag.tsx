import { cn } from '@/lib/utils';
import type { PipTone } from '@/types/common';
import { PILL } from '@/data/console-ui';

const PILL_TONES: Partial<Record<PipTone, string>> = {
  blue: PILL.blue,
  green: PILL.green,
  red: PILL.red,
  amber: PILL.amber,
  teal: PILL.teal,
};

export function TrackingTag({
  label,
  tone,
  dot = true,
  className,
}: {
  label: string;
  tone: PipTone;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        PILL.base,
        PILL_TONES[tone] ?? PILL.grey,
        !dot && PILL.noDot,
        className
      )}
    >
      {label}
    </span>
  );
}
