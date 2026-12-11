'use client';

import { Button } from '@/components/admin/ui/Button';
import { cn } from '@/lib/utils';
import type { CommonButtonProps } from '@/types/components/admin';

export function CommonButton({
  label,
  className,
  variant = 'default',
  size = 'sm',
  ...props
}: CommonButtonProps) {
  return (
    <Button
      variant={variant}
      size={size}
      className={cn('shrink-0', className)}
      {...props}
    >
      {label}
    </Button>
  );
}
