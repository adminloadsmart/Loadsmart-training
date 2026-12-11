import { cn } from '@/lib/utils';
import type { TrackingOwnerAvatarProps } from '@/types/components/tracking';

/** Desk-owner initials chip shown beside row actions. */
export function TrackingOwnerAvatar({
  initials,
  className,
}: TrackingOwnerAvatarProps) {
  return (
    <span
      title={`Owned by ${initials}`}
      className={cn(
        'flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-[10.5px] font-bold text-foreground',
        className
      )}
    >
      {initials}
    </span>
  );
}
