import Image from 'next/image';

import type { ApplicationLogoProps } from '@/types/components/layout';
import { cn } from '@/lib/utils';

export function ApplicationLogo({
  className,
  label = 'Loadsmart',
}: ApplicationLogoProps) {
  return (
    <Image
      src="/logo/LoadSmart Coloured_SVG.svg"
      alt={label}
      width={2790}
      height={533}
      priority
      unoptimized
      className={cn('block', className)}
    />
  );
}
