import { cn } from '@/lib/utils';
import {
  PIP_DOT_CLASSES,
  PIP_HIGH_CONTRAST_TONE_CLASSES,
  PIP_TONE_CLASSES,
} from '@/data/common/admin-ui';
import type { PipProps } from '@/types/components/admin';

export function Pip({
  label,
  tone = 'muted',
  dot = true,
  highContrast = false,
  className,
}: PipProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-[12px] font-semibold leading-none ring-1 ring-inset',
        highContrast
          ? PIP_HIGH_CONTRAST_TONE_CLASSES[tone]
          : PIP_TONE_CLASSES[tone],
        className
      )}
    >
      {dot ? (
        <span
          aria-hidden="true"
          className={cn(
            'h-1.5 w-1.5 shrink-0 rounded-full',
            PIP_DOT_CLASSES[tone]
          )}
        />
      ) : null}
      {label}
    </span>
  );
}
